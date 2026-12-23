import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, Box, Camera, Flame, Loader2, ShieldAlert, Smartphone, Video, VideoOff } from 'lucide-react';
import { agniApiUrl } from '@/lib/agniClient';

const SCREEN_CLASSES = new Set(['cell phone', 'tv', 'laptop', 'monitor']);

function boxIoU(b1, b2) {
    const x1 = Math.max(b1[0], b2[0]);
    const y1 = Math.max(b1[1], b2[1]);
    const x2 = Math.min(b1[2], b2[2]);
    const y2 = Math.min(b1[3], b2[3]);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    const a1 = Math.max(0, b1[2] - b1[0]) * Math.max(0, b1[3] - b1[1]);
    const a2 = Math.max(0, b2[2] - b2[0]) * Math.max(0, b2[3] - b2[1]);
    return inter / Math.max(a1 + a2 - inter, 1e-6);
}

function isInsideExpanded(inner, outer, pad = 0.15) {
    const cx = (inner[0] + inner[2]) / 2;
    const cy = (inner[1] + inner[3]) / 2;
    const ow = Math.max(1, outer[2] - outer[0]);
    const oh = Math.max(1, outer[3] - outer[1]);
    return (
        cx >= outer[0] - ow * pad &&
        cx <= outer[2] + ow * pad &&
        cy >= outer[1] - oh * pad &&
        cy <= outer[3] + oh * pad
    );
}

function findMatchingScreen(fireBox, cocoObjects = []) {
    if (!Array.isArray(fireBox) || fireBox.length < 4) return null;
    for (const obj of cocoObjects) {
        if (!SCREEN_CLASSES.has(String(obj.class_name || '').toLowerCase())) continue;
        if (!Array.isArray(obj.bbox) || obj.bbox.length < 4) continue;
        if (boxIoU(fireBox, obj.bbox) > 0.10 || isInsideExpanded(fireBox, obj.bbox, 0.15)) {
            return obj.class_name;
        }
    }
    return null;
}

function drawVisionBoxes(ctx, dets = [], tracks = [], activities = []) {
    const actByTrack = new Map();
    for (const a of activities) {
        if (a.track_id !== undefined && a.track_id !== null && a.activity) {
            actByTrack.set(String(a.track_id), String(a.activity).replaceAll('_', ' '));
        }
    }
    const items = tracks.length > 0 ? tracks : dets;
    for (const item of items) {
        const box = item.bbox || item.bounding_box;
        if (!Array.isArray(box) || box.length < 4) continue;
        const [x1, y1, x2, y2] = box;
        const w = Math.max(1, x2 - x1);
        const h = Math.max(1, y2 - y1);
        const labelBase = item.class_name || item.label || item.object_label || 'object';
        const tid = item.track_id !== undefined && item.track_id !== null ? ` #${item.track_id}` : '';
        const action = (item.track_id !== undefined && actByTrack.get(String(item.track_id))) ? ` · ${actByTrack.get(String(item.track_id))}` : '';
        const conf = typeof item.confidence === 'number' ? ` ${Math.round(item.confidence * 100)}%` : '';
        const text = `${labelBase}${tid}${action}${conf}`;

        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x1, y1, w, h);

        ctx.font = '600 12px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(text).width + 10;
        const ly = Math.max(18, y1);
        ctx.fillStyle = 'rgba(8, 145, 178, 0.9)';
        ctx.fillRect(x1, ly - 18, tw, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x1 + 5, ly - 5);
    }
}

function drawCocoBoxes(ctx, objs = []) {
    for (const obj of objs) {
        const box = obj.bbox;
        if (!Array.isArray(box) || box.length < 4) continue;
        const [x1, y1, x2, y2] = box;
        const w = Math.max(1, x2 - x1);
        const h = Math.max(1, y2 - y1);
        const isScreen = SCREEN_CLASSES.has(String(obj.class_name || '').toLowerCase());
        const conf = typeof obj.confidence === 'number' ? ` ${Math.round(obj.confidence * 100)}%` : '';
        const text = `${obj.class_name}${conf}`;

        ctx.strokeStyle = isScreen ? '#a855f7' : '#8b5cf6';
        ctx.lineWidth = 2;
        ctx.strokeRect(x1, y1, w, h);

        ctx.font = '600 12px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(text).width + 10;
        const ly = Math.max(18, y1);
        ctx.fillStyle = isScreen ? 'rgba(147, 51, 234, 0.92)' : 'rgba(109, 40, 217, 0.88)';
        ctx.fillRect(x1, ly - 18, tw, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x1 + 5, ly - 5);
    }
}

function drawFireBoxes(ctx, dets = [], cocoObjects = []) {
    let suppressedCount = 0;
    let activeFire = false;
    let activeSmoke = false;
    let suppressedScreen = null;

    for (const d of dets) {
        const box = d.bounding_box || d.bbox;
        if (!Array.isArray(box) || box.length < 4) continue;
        const [x1, y1, x2, y2] = box;
        const w = Math.max(1, x2 - x1);
        const h = Math.max(1, y2 - y1);
        const cls = String(d.class_name || d.event_type || 'fire').toLowerCase();
        const isSmoke = cls.includes('smoke');
        const screenLabel = findMatchingScreen(box, cocoObjects);

        if (screenLabel) {
            suppressedCount += 1;
            suppressedScreen = screenLabel;
            ctx.save();
            ctx.setLineDash([8, 5]);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 3;
            ctx.strokeRect(x1, y1, w, h);
            ctx.restore();

            const text = `VIDEO ON ${screenLabel.toUpperCase()} — NO ALERT`;
            ctx.font = '700 11px Inter, system-ui, sans-serif';
            const tw = ctx.measureText(text).width + 10;
            const ly = Math.max(18, y1);
            ctx.fillStyle = 'rgba(217, 119, 6, 0.94)';
            ctx.fillRect(x1, ly - 18, tw, 18);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(text, x1 + 5, ly - 5);
            continue;
        }

        if (isSmoke) activeSmoke = true;
        else activeFire = true;

        const stroke = isSmoke ? '#f97316' : '#dc2626';
        const bg = isSmoke ? 'rgba(249, 115, 22, 0.92)' : 'rgba(220, 38, 38, 0.92)';
        const conf = typeof d.confidence === 'number' ? ` ${Math.round(d.confidence * 100)}%` : '';
        const text = `${cls.toUpperCase()}${conf}`;

        ctx.strokeStyle = stroke;
        ctx.lineWidth = 3;
        ctx.strokeRect(x1, y1, w, h);

        ctx.font = '700 12px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(text).width + 10;
        const ly = Math.max(18, y1);
        ctx.fillStyle = bg;
        ctx.fillRect(x1, ly - 18, tw, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x1 + 5, ly - 5);
    }

    return { suppressedCount, suppressedScreen, activeFire, activeSmoke };
}

function fireBadgeClass(state = '') {
    const s = String(state).toUpperCase();
    if (s.includes('SCREEN')) return 'bg-violet-100 text-violet-800 border-violet-200';
    if (s.includes('FIRE')) return 'bg-red-100 text-red-700 border-red-200';
    if (s.includes('SMOKE') || s.includes('THERMAL')) return 'bg-orange-100 text-orange-700 border-orange-200';
    if (s.includes('DEGRADED') || s === 'UNKNOWN') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
}

export default function CameraMonitorPanel({ active, onClose }) {
    const [mode, setMode] = useState('webcam'); // 'webcam' | 'gateway'
    const [enableVision, setEnableVision] = useState(true);
    const [enableObjects, setEnableObjects] = useState(true);
    const [enableFire, setEnableFire] = useState(true);

    const [webcamReady, setWebcamReady] = useState(false);
    const [webcamError, setWebcamError] = useState(null);
    const [cameras, setCameras] = useState([]);
    const [selectedCamId, setSelectedCamId] = useState(null);
    const [gwSnapshotUrl, setGwSnapshotUrl] = useState(null);
    const [gwError, setGwError] = useState(null);

    const [visionStats, setVisionStats] = useState({ count: 0, tracks: 0, objects: 0, ms: null, activities: [] });
    const [fireStats, setFireStats] = useState({ state: 'IDLE', dets: 0, maxConf: 0, ms: null, fire: false, smoke: false, screen: null });

    const videoRef = useRef(null);
    const overlayRef = useRef(null);
    const captureRef = useRef(null);
    const streamRef = useRef(null);
    const runningRef = useRef(false);
    const visionRef = useRef(enableVision);
    const objectsRef = useRef(enableObjects);
    const fireRef = useRef(enableFire);

    useEffect(() => { visionRef.current = enableVision; }, [enableVision]);
    useEffect(() => { objectsRef.current = enableObjects; }, [enableObjects]);
    useEffect(() => { fireRef.current = enableFire; }, [enableFire]);

    // Load registered Vision AI cameras whenever panel opens
    useEffect(() => {
        if (!active) return;
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch(`${agniApiUrl}/api/v1/vision/cameras`);
                if (!res.ok) return;
                const data = await res.json();
                if (cancelled) return;
                const list = Array.isArray(data?.cameras) ? data.cameras : [];
                setCameras(list);
                if (list.length > 0 && !selectedCamId) {
                    const live = list.find((c) => c.status === 'CONNECTED' || c.status === 'ONLINE');
                    setSelectedCamId((live || list[0]).camera_id);
                }
            } catch {
                // Gateway offline handled by error UI
            }
        })();
        return () => { cancelled = true; };
    }, [active, selectedCamId]);

    // Webcam live dual-AI loop
    useEffect(() => {
        if (!active || mode !== 'webcam') return;
        let cancelled = false;
        runningRef.current = true;
        setWebcamError(null);
        setWebcamReady(false);

        const stopStream = () => {
            runningRef.current = false;
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
                streamRef.current = null;
            }
        };

        const runLoop = async () => {
            while (runningRef.current && !cancelled) {
                const video = videoRef.current;
                const canvas = overlayRef.current;
                const capture = captureRef.current;
                if (!video || !canvas || !capture || video.readyState < 2 || !video.videoWidth) {
                    await new Promise((r) => setTimeout(r, 200));
                    continue;
                }

                const vw = video.videoWidth;
                const vh = video.videoHeight;
                if (canvas.width !== vw || canvas.height !== vh) {
                    canvas.width = vw;
                    canvas.height = vh;
                }
                if (capture.width !== vw || capture.height !== vh) {
                    capture.width = vw;
                    capture.height = vh;
                }

                const cctx = capture.getContext('2d');
                cctx.drawImage(video, 0, 0, vw, vh);
                const blob = await new Promise((resolve) => capture.toBlob(resolve, 'image/jpeg', 0.78));
                if (!blob || cancelled || !runningRef.current) continue;

                const doVision = visionRef.current;
                const doFire = fireRef.current;
                const tV0 = performance.now();
                const tF0 = performance.now();

                const visionPromise = doVision
                    ? (() => {
                        const fd = new FormData();
                        fd.append('file', blob, 'webcam.jpg');
                        fd.append('camera_id', 'WEBCAM_LIVE');
                        fd.append('conf', '0.50');
                        return fetch(`${agniApiUrl}/api/v1/vision/detections/image`, { method: 'POST', body: fd })
                            .then((r) => (r.ok ? r.json() : null))
                            .then((data) => ({ data, ms: Math.round(performance.now() - tV0) }))
                            .catch(() => null);
                    })()
                    : Promise.resolve(null);

                const firePromise = doFire
                    ? (() => {
                        const fd = new FormData();
                        fd.append('file', blob, 'webcam.jpg');
                        fd.append('camera_id', 'WEBCAM_LIVE');
                        fd.append('location_id', 'live_monitor');
                        return fetch(`${agniApiUrl}/api/v1/fire/detect/fire-smoke`, { method: 'POST', body: fd })
                            .then((r) => (r.ok ? r.json() : null))
                            .then((data) => ({ data, ms: Math.round(performance.now() - tF0) }))
                            .catch(() => null);
                    })()
                    : Promise.resolve(null);

                const [vRes, fRes] = await Promise.all([visionPromise, firePromise]);
                if (cancelled || !runningRef.current) break;

                const octx = canvas.getContext('2d');
                octx.clearRect(0, 0, vw, vh);

                let cocoObjects = [];
                if (vRes?.data) {
                    const dets = Array.isArray(vRes.data.detections) ? vRes.data.detections : [];
                    const tracks = Array.isArray(vRes.data.tracks) ? vRes.data.tracks : [];
                    const acts = Array.isArray(vRes.data.activities) ? vRes.data.activities : [];
                    cocoObjects = Array.isArray(vRes.data.coco_objects) ? vRes.data.coco_objects : [];
                    drawVisionBoxes(octx, dets, tracks, acts);
                    if (objectsRef.current && cocoObjects.length > 0) {
                        drawCocoBoxes(octx, cocoObjects);
                    }
                    setVisionStats({
                        count: dets.length,
                        tracks: tracks.length,
                        objects: cocoObjects.length,
                        ms: vRes.data.latency_ms ? Math.round(vRes.data.latency_ms) : vRes.ms,
                        activities: acts.slice(0, 4).map((a) => `${a.object_label || 'person'}: ${String(a.activity || '').replaceAll('_', ' ')}`).filter(Boolean),
                    });
                } else if (!doVision) {
                    setVisionStats({ count: 0, tracks: 0, objects: 0, ms: null, activities: [] });
                }

                if (fRes?.data) {
                    const fdets = Array.isArray(fRes.data.detections) ? fRes.data.detections : [];
                    const fCheck = drawFireBoxes(octx, fdets, cocoObjects);
                    let displayState = fRes.data.safety_state || 'NORMAL';
                    if (fCheck.suppressedCount > 0 && !fCheck.activeFire && !fCheck.activeSmoke) {
                        displayState = `SCREEN VIDEO (${fCheck.suppressedScreen || 'phone'}) — NO ALERT`;
                    }
                    setFireStats({
                        state: displayState,
                        dets: fdets.length,
                        maxConf: Math.round((fRes.data.max_confidence || 0) * 100),
                        ms: fRes.ms,
                        fire: fCheck.activeFire,
                        smoke: fCheck.activeSmoke,
                        screen: fCheck.suppressedScreen,
                    });
                } else if (!doFire) {
                    setFireStats({ state: 'PAUSED', dets: 0, maxConf: 0, ms: null, fire: false, smoke: false, screen: null });
                }

                await new Promise((r) => setTimeout(r, 150));
            }
        };

        (async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                setWebcamError('This browser does not support webcam access.');
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 } },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(() => {});
                }
                setWebcamReady(true);
                runLoop();
            } catch (err) {
                setWebcamError(err instanceof Error ? `Camera access denied/unavailable: ${err.message}` : 'Could not open webcam.');
            }
        })();

        return () => {
            cancelled = true;
            stopStream();
        };
    }, [active, mode]);

    // Gateway-connected camera polling + Fire AI overlay
    useEffect(() => {
        if (!active || mode !== 'gateway' || !selectedCamId) return;
        let cancelled = false;
        let objUrl = null;
        setGwError(null);

        const poll = async () => {
            while (!cancelled) {
                try {
                    const snapRes = await fetch(`${agniApiUrl}/api/v1/vision/cameras/${encodeURIComponent(selectedCamId)}/snapshot?t=${Date.now()}`);
                    if (!snapRes.ok) {
                        setGwError('No live snapshot yet — camera may be disconnected or opening.');
                        setGwSnapshotUrl(null);
                    } else {
                        const blob = await snapRes.blob();
                        if (cancelled) break;
                        const nextUrl = URL.createObjectURL(blob);
                        if (objUrl) URL.revokeObjectURL(objUrl);
                        objUrl = nextUrl;
                        setGwSnapshotUrl(nextUrl);
                        setGwError(null);

                        if (fireRef.current) {
                            const t0 = performance.now();
                            const fd = new FormData();
                            fd.append('file', blob, `${selectedCamId}.jpg`);
                            fd.append('camera_id', selectedCamId);
                            fd.append('location_id', selectedCamId);
                            const fRes = await fetch(`${agniApiUrl}/api/v1/fire/detect/fire-smoke`, { method: 'POST', body: fd })
                                .then((r) => (r.ok ? r.json() : null))
                                .catch(() => null);
                            if (fRes && !cancelled) {
                                const fdets = Array.isArray(fRes.detections) ? fRes.detections : [];
                                setFireStats({
                                    state: fRes.safety_state || 'NORMAL',
                                    dets: fdets.length,
                                    maxConf: Math.round((fRes.max_confidence || 0) * 100),
                                    ms: Math.round(performance.now() - t0),
                                    fire: Boolean(fRes.fire_detected),
                                    smoke: Boolean(fRes.smoke_detected),
                                });
                            }
                        }

                        if (visionRef.current) {
                            const dRes = await fetch(`${agniApiUrl}/api/v1/vision/cameras/${encodeURIComponent(selectedCamId)}/tracks`)
                                .then((r) => (r.ok ? r.json() : null))
                                .catch(() => null);
                            if (dRes && !cancelled) {
                                const trk = Array.isArray(dRes.tracks) ? dRes.tracks : [];
                                setVisionStats({ count: trk.length, tracks: trk.length, ms: null, activities: [] });
                            }
                        }
                    }
                } catch {
                    setGwError('Unable to reach AGNI Gateway for camera frames.');
                }
                await new Promise((r) => setTimeout(r, 900));
            }
        };

        poll();
        return () => {
            cancelled = true;
            if (objUrl) URL.revokeObjectURL(objUrl);
        };
    }, [active, mode, selectedCamId]);

    if (!active) return null;

    const selectedCam = cameras.find((c) => c.camera_id === selectedCamId);

    return _jsxs("div", {
        className: "mb-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
        children: [
            _jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3",
                children: [
                    _jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                            _jsx("span", { className: "h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" }),
                            _jsx("p", { className: "text-sm font-semibold text-slate-900", children: "Live Dual-AI Camera Monitoring" }),
                            _jsx("span", { className: "rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800", children: "Advisory only" }),
                        ],
                    }),
                    _jsxs("div", {
                        className: "flex flex-wrap items-center gap-2",
                        children: [
                            _jsxs("button", {
                                type: "button",
                                onClick: () => setEnableVision((v) => !v),
                                className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${enableVision ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-500'}`,
                                children: [_jsx(Activity, { className: "h-3 w-3" }), " Vision AI"],
                            }),
                            _jsxs("button", {
                                type: "button",
                                onClick: () => setEnableObjects((v) => !v),
                                className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${enableObjects ? 'bg-violet-100 text-violet-800' : 'bg-slate-100 text-slate-500'}`,
                                children: [_jsx(Box, { className: "h-3 w-3" }), " Objects"],
                            }),
                            _jsxs("button", {
                                type: "button",
                                onClick: () => setEnableFire((v) => !v),
                                className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${enableFire ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-500'}`,
                                children: [_jsx(Flame, { className: "h-3 w-3" }), " Fire AI"],
                            }),
                            _jsxs("div", {
                                className: "flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs",
                                children: [
                                    _jsxs("button", {
                                        type: "button",
                                        onClick: () => setMode('webcam'),
                                        className: `inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${mode === 'webcam' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`,
                                        children: [_jsx(Video, { className: "h-3 w-3" }), " Webcam"],
                                    }),
                                    _jsxs("button", {
                                        type: "button",
                                        onClick: () => setMode('gateway'),
                                        className: `inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${mode === 'gateway' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`,
                                        children: [_jsx(Camera, { className: "h-3 w-3" }), " Cameras (", cameras.length, ")"],
                                    }),
                                ],
                            }),
                            onClose && _jsx("button", {
                                type: "button",
                                onClick: onClose,
                                className: "rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800",
                                children: "Hide",
                            }),
                        ],
                    }),
                ],
            }),

            mode === 'webcam' && _jsxs("div", {
                className: "p-4",
                children: [
                    webcamError ? _jsxs("div", {
                        className: "flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900",
                        children: [_jsx(VideoOff, { className: "h-5 w-5 shrink-0" }), _jsx("span", { children: webcamError })],
                    }) : _jsxs("div", {
                        className: "relative mx-auto flex max-w-2xl items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950",
                        children: [
                            _jsx("video", { ref: videoRef, muted: true, playsInline: true, className: "block max-h-[380px] w-full object-contain" }),
                            _jsx("canvas", { ref: overlayRef, className: "pointer-events-none absolute inset-0 h-full w-full object-contain" }),
                            _jsx("canvas", { ref: captureRef, className: "hidden" }),
                            !webcamReady && _jsxs("div", {
                                className: "absolute inset-0 flex items-center justify-center gap-2 bg-slate-950/70 text-sm text-white",
                                children: [_jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " Opening camera…"],
                            }),
                        ],
                    }),
                ],
            }),

            mode === 'gateway' && _jsxs("div", {
                className: "p-4 space-y-3",
                children: [
                    cameras.length === 0 ? _jsx("div", {
                        className: "rounded-lg border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500",
                        children: "No cameras registered in Vision AI yet. Switch to Webcam mode or connect an RTSP/video stream.",
                    }) : _jsxs(_FragmentOrDiv, {
                        children: [
                            _jsx("div", {
                                className: "flex flex-wrap gap-2",
                                children: cameras.map((cam) => _jsxs("button", {
                                    type: "button",
                                    onClick: () => setSelectedCamId(cam.camera_id),
                                    className: `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${selectedCamId === cam.camera_id ? 'border-cyan-600 bg-cyan-50 text-cyan-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`,
                                    children: [
                                        _jsx("span", { className: `h-2 w-2 rounded-full ${cam.status === 'CONNECTED' || cam.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-red-500'}` }),
                                        cam.name || cam.camera_id,
                                        _jsx("span", { className: "text-[10px] opacity-70", children: cam.zone }),
                                    ],
                                }, cam.camera_id)),
                            }),
                            selectedCam && selectedCam.status !== 'CONNECTED' && selectedCam.status !== 'ONLINE' && _jsxs("div", {
                                className: "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900",
                                children: [
                                    _jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0" }),
                                    _jsxs("div", {
                                        children: [
                                            _jsxs("p", { className: "font-semibold", children: [selectedCam.name, " is ", selectedCam.status, " (", selectedCam.last_error || 'source unreachable', ")"] }),
                                            _jsxs("p", { className: "mt-0.5 text-amber-800", children: ["Source: ", _jsx("code", { className: "font-mono", children: selectedCam.source_masked || 'unknown' }), ". Use an RTSP/video URL, or switch to the ", _jsx("b", { children: "Webcam" }), " tab above for live dual tracking."] }),
                                        ],
                                    }),
                                ],
                            }),
                            gwSnapshotUrl ? _jsx("div", {
                                className: "mx-auto max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-slate-950",
                                children: _jsx("img", { src: gwSnapshotUrl, alt: selectedCamId || 'Camera feed', className: "block max-h-[380px] w-full object-contain" }),
                            }) : gwError && _jsx("div", {
                                className: "rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500",
                                children: gwError,
                            }),
                        ],
                    }),
                ],
            }),

            _jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs",
                children: [
                    _jsxs("div", {
                        className: "flex flex-wrap items-center gap-2",
                        children: [
                            _jsxs("span", {
                                className: "inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 font-semibold text-cyan-800",
                                children: [
                                    _jsx(Activity, { className: "h-3 w-3" }),
                                    "Vision: ", visionStats.tracks, " tracks · ", visionStats.objects, " objs",
                                    visionStats.ms !== null ? ` · ${visionStats.ms} ms` : '',
                                ],
                            }),
                            _jsxs("span", {
                                className: `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${fireBadgeClass(fireStats.state)}`,
                                children: [
                                    fireStats.screen ? _jsx(Smartphone, { className: "h-3 w-3" }) : _jsx(Flame, { className: "h-3 w-3" }),
                                    "Fire AI: ", String(fireStats.state).replaceAll('_', ' '),
                                    !fireStats.screen && fireStats.dets > 0 ? ` (${fireStats.maxConf}%)` : '',
                                    fireStats.ms !== null ? ` · ${fireStats.ms} ms` : '',
                                ],
                            }),
                        ],
                    }),
                    _jsxs("span", {
                        className: "inline-flex items-center gap-1 text-[11px] text-slate-500",
                        children: [_jsx(ShieldAlert, { className: "h-3.5 w-3.5 text-amber-600" }), " AI detections are advisory — human review required"],
                    }),
                ],
            }),
        ],
    });
}

function _FragmentOrDiv({ children }) {
    return _jsxs("div", { className: "space-y-3", children });
}
