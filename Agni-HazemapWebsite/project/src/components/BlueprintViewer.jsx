import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { AlertTriangle, Camera, Loader2, MapPin } from 'lucide-react';
import { detectorMapUrl, resolveBlueprintOverlay } from '@/lib/zoneDetector';
import { getRooms, getSpatialObservations, getZones } from '@/lib/agniClient';

const zoneStyle = {
    red: 'bg-red-100 text-red-700', orange: 'bg-orange-100 text-orange-700',
    yellow: 'bg-amber-100 text-amber-700', green: 'bg-emerald-100 text-emerald-700',
    high_alert: 'bg-red-200 text-red-900',
    restricted: 'bg-red-100 text-red-700',
};

const polyColors = {
    red: { fill: 'rgba(239, 68, 68, 0.24)', stroke: '#dc2626', text: '#991b1b' },
    orange: { fill: 'rgba(249, 115, 22, 0.22)', stroke: '#ea580c', text: '#9a3412' },
    yellow: { fill: 'rgba(245, 158, 11, 0.20)', stroke: '#d97706', text: '#92400e' },
    green: { fill: 'rgba(16, 185, 129, 0.18)', stroke: '#059669', text: '#065f46' },
};

export default function BlueprintViewer({ blueprintUrl, workspaceId = null, rooms = {}, stats, mapUpdatedAt, overlay = null, imageSize = null }) {
    const [mapTick, setMapTick] = useState(Date.now());
    const [gwRooms, setGwRooms] = useState({});
    const [gwZones, setGwZones] = useState([]);
    const [observations, setObservations] = useState([]);
    const [resolvedResult, setResolvedResult] = useState(null);
    const [resolvingOverlay, setResolvingOverlay] = useState(false);
    const [showRooms, setShowRooms] = useState(true);
    const [showDoors, setShowDoors] = useState(true);
    const [showSafety, setShowSafety] = useState(true);

    useEffect(() => {
        if (!mapUpdatedAt)
            return;
        setMapTick(Date.now());
        const timer = window.setInterval(() => setMapTick(Date.now()), 5000);
        return () => window.clearInterval(timer);
    }, [mapUpdatedAt]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [rRes, zRes, oRes] = await Promise.all([
                    getRooms(),
                    getZones(),
                    getSpatialObservations({ limit: 40 }),
                ]);
                if (cancelled) return;
                const mapped = {};
                for (const r of (rRes?.rooms || [])) {
                    mapped[r.name || r.room_code] = { zone: r.room_type || 'green', verified: r.verified };
                }
                setGwRooms(mapped);
                setGwZones(zRes?.zones || []);
                setObservations((oRes?.observations || []).filter((o) => o.calibrated && Array.isArray(o.blueprint_xy)));
            } catch {
                // Gateway offline — keep uploaded blueprint panel working cleanly
            }
        })();
        return () => { cancelled = true; };
    }, [mapTick]);

    useEffect(() => {
        if (overlay || (!workspaceId && !blueprintUrl)) {
            setResolvedResult(null);
            return;
        }
        let cancelled = false;
        setResolvingOverlay(true);
        resolveBlueprintOverlay(workspaceId, blueprintUrl)
            .then((res) => {
                if (!cancelled && res) setResolvedResult(res);
            })
            .catch(() => {
                // Keep raw blueprint visible if Gateway / Blueprint AI is offline
            })
            .finally(() => {
                if (!cancelled) setResolvingOverlay(false);
            });
        return () => { cancelled = true; };
    }, [overlay, workspaceId, blueprintUrl]);

    const effectiveOverlay = overlay || resolvedResult?.overlay || null;
    const effectiveRooms = Object.keys(rooms).length > 0 ? rooms : (resolvedResult?.rooms || {});
    const effectiveStats = resolvedResult?.statistics || stats;
    const effectiveImageSize = imageSize || resolvedResult?.imageSize || null;
    const resolvedBlueprintId = resolvedResult?.blueprint_id || null;

    const mergedRooms = Object.keys(effectiveRooms).length > 0 ? effectiveRooms : gwRooms;
    const entries = Object.entries(mergedRooms);
    const hasTwoPanels = Boolean(blueprintUrl) && Boolean(mapUpdatedAt);

    // Prefer rich room polygons from Blueprint AI /results overlay
    const aiRooms = Array.isArray(effectiveOverlay?.rooms) ? effectiveOverlay.rooms : [];
    const aiDoors = Array.isArray(effectiveOverlay?.doors) ? effectiveOverlay.doors : [];
    const aiSymbols = Array.isArray(effectiveOverlay?.safety_symbols) ? effectiveOverlay.safety_symbols : [];

    return (_jsxs("div", { className: "space-y-4", children: [
        resolvingOverlay && (_jsxs("div", { className: "flex items-center gap-2 rounded-lg border border-cyan-100 bg-cyan-50 px-3 py-2 text-xs font-medium text-cyan-800", children: [
            _jsx(Loader2, { className: "h-3.5 w-3.5 animate-spin" }), " Loading AI-detected room polygons & zones…",
        ] })),
        _jsxs("div", { className: `grid gap-4 ${hasTwoPanels ? 'lg:grid-cols-2' : 'grid-cols-1'}`, children: [
            blueprintUrl && !mapUpdatedAt && _jsx(MapPanel, {
                title: "Uploaded blueprint",
                imageUrl: blueprintUrl,
                zones: gwZones,
                observations,
                aiRooms, aiDoors, aiSymbols, imageSize: effectiveImageSize,
                showRooms, showDoors, showSafety,
                setShowRooms, setShowDoors, setShowSafety,
            }),
            blueprintUrl && mapUpdatedAt && _jsx(MapPanel, {
                title: "Uploaded blueprint",
                imageUrl: blueprintUrl,
                hideFallbackOnError: false,
            }),
            mapUpdatedAt && _jsx(MapPanel, {
                title: "AI-detected rooms & hazard map",
                imageUrl: detectorMapUrl(mapTick, resolvedBlueprintId),
                zones: gwZones,
                observations,
                aiRooms, aiDoors, aiSymbols, imageSize: effectiveImageSize,
                showRooms, showDoors, showSafety,
                setShowRooms, setShowDoors, setShowSafety,
                hideFallbackOnError: true,
            }),
        ] }),
        effectiveStats && (_jsxs("div", { className: "grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-5", children: [
            _jsx(Metric, { label: "Rooms", value: effectiveStats.total ?? entries.length }),
            _jsx(Metric, { label: "Red", value: effectiveStats.red ?? 0, className: "text-red-600" }),
            _jsx(Metric, { label: "Orange", value: effectiveStats.orange ?? 0, className: "text-orange-600" }),
            _jsx(Metric, { label: "Yellow", value: effectiveStats.yellow ?? 0, className: "text-amber-600" }),
            _jsx(Metric, { label: "Green", value: effectiveStats.green ?? 0, className: "text-emerald-600" }),
        ] })),
        entries.length > 0 && (_jsxs("div", { className: "rounded-xl border border-slate-200 bg-white", children: [
            _jsxs("div", { className: "flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800", children: [
                _jsx(MapPin, { className: "h-4 w-4 text-blue-600" }), " Detected rooms (", entries.length, ")",
            ] }),
            _jsx("div", { className: "divide-y divide-slate-100", children: entries.map(([name, room]) => (_jsxs("div", { className: "flex items-center justify-between gap-3 px-4 py-3 text-sm", children: [
                _jsx("span", { className: "font-medium text-slate-800", children: name }),
                _jsxs("span", { className: "flex items-center gap-2", children: [
                    room.camera && _jsx(Camera, { className: "h-4 w-4 text-cyan-600", "aria-label": "Camera assigned" }),
                    room.alert && _jsx(AlertTriangle, { className: "h-4 w-4 text-red-600", "aria-label": "Alert" }),
                    _jsx("span", { className: `rounded-full px-2 py-1 text-xs font-semibold capitalize ${zoneStyle[room.zone] ?? 'bg-slate-100 text-slate-700'}`, children: String(room.zone || 'unknown').replace('_', ' ') }),
                ] }),
            ] }, name))) }),
        ] })),
    ] }));
}

function MapPanel({
    title, imageUrl, zones = [], observations = [],
    aiRooms = [], aiDoors = [], aiSymbols = [], imageSize = null,
    showRooms = true, showDoors = true, showSafety = true,
    setShowRooms, setShowDoors, setShowSafety,
    hideFallbackOnError = false,
}) {
    const [imgError, setImgError] = useState(false);
    const [naturalDim, setNaturalDim] = useState(null);

    const viewW = naturalDim?.w || imageSize?.width || 1200;
    const viewH = naturalDim?.h || imageSize?.height || 800;
    const hasAiOverlay = aiRooms.length > 0 || aiDoors.length > 0 || aiSymbols.length > 0;
    const hasAnyOverlay = hasAiOverlay || zones.length > 0 || observations.length > 0;
    const fontSize = Math.max(12, Math.round(Math.min(viewW, viewH) * 0.018));

    return _jsxs("div", { className: "overflow-hidden rounded-xl border border-slate-200 bg-white", children: [
        _jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3", children: [
            _jsx("p", { className: "text-sm font-semibold text-slate-800", children: title }),
            _jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
                hasAiOverlay && setShowRooms && _jsxs("button", {
                    type: "button", onClick: () => setShowRooms((v) => !v),
                    className: `rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${showRooms ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`,
                    children: ["Rooms (", aiRooms.length, ")"],
                }),
                aiDoors.length > 0 && setShowDoors && _jsxs("button", {
                    type: "button", onClick: () => setShowDoors((v) => !v),
                    className: `rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${showDoors ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'}`,
                    children: ["Doors (", aiDoors.length, ")"],
                }),
                aiSymbols.length > 0 && setShowSafety && _jsxs("button", {
                    type: "button", onClick: () => setShowSafety((v) => !v),
                    className: `rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${showSafety ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-500'}`,
                    children: ["Safety (", aiSymbols.length, ")"],
                }),
                observations.length > 0 && _jsxs("span", { className: "rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700", children: [observations.length, " pts"] }),
            ] }),
        ] }),
        _jsx("div", { className: "flex items-center justify-center bg-slate-50 p-3", children:
            hideFallbackOnError && imgError
                ? _jsx("div", { className: "flex aspect-video w-full items-center justify-center px-4 text-center text-xs text-slate-500", children: "Start the Vision/Gateway service to render the live hazard map." })
                : _jsxs("div", { className: "relative inline-block max-w-full", children: [
                    _jsx("img", {
                        src: imageUrl,
                        alt: title,
                        onError: () => setImgError(true),
                        onLoad: (e) => {
                            const { naturalWidth, naturalHeight } = e.currentTarget;
                            if (naturalWidth > 0 && naturalHeight > 0) {
                                setNaturalDim({ w: naturalWidth, h: naturalHeight });
                            }
                        },
                        className: "block max-h-[420px] w-auto max-w-full rounded border border-slate-200 bg-white",
                    }),
                    hasAnyOverlay && _jsxs("svg", {
                        viewBox: `0 0 ${viewW} ${viewH}`,
                        className: "pointer-events-none absolute inset-0 h-full w-full",
                        "aria-label": "AI-detected blueprint overlay",
                        children: [
                            // 1. AI-detected room polygons + labels
                            showRooms && aiRooms.map((rm, idx) => {
                                const ring = rm.geometry?.coordinates?.[0] || [];
                                if (ring.length < 3) return null;
                                const pts = ring.map((p) => `${p[0]},${p[1]}`).join(' ');
                                const pal = polyColors[rm.zone] || polyColors.green;
                                const cx = Array.isArray(rm.position) ? rm.position[0] : ring[0][0];
                                const cy = Array.isArray(rm.position) ? rm.position[1] : ring[0][1];
                                const label = (rm.name || rm.room_type || `Room ${idx + 1}`).slice(0, 26);
                                return _jsxs("g", {
                                    children: [
                                        _jsx("polygon", {
                                            points: pts,
                                            fill: pal.fill,
                                            stroke: pal.stroke,
                                            strokeWidth: Math.max(2, Math.round(viewW * 0.0025)),
                                        }),
                                        _jsx("text", {
                                            x: cx,
                                            y: cy,
                                            textAnchor: "middle",
                                            dominantBaseline: "middle",
                                            fontSize,
                                            fontWeight: "700",
                                            fill: pal.text,
                                            stroke: "#ffffff",
                                            strokeWidth: Math.max(2, Math.round(fontSize * 0.25)),
                                            paintOrder: "stroke",
                                            children: label,
                                        }),
                                    ],
                                }, rm.room_id || `rm-${idx}`);
                            }),
                            // 2. Doors / Emergency Exits
                            showDoors && aiDoors.map((d, idx) => {
                                if (!Array.isArray(d.position)) return null;
                                return _jsx("circle", {
                                    cx: d.position[0],
                                    cy: d.position[1],
                                    r: Math.max(5, Math.round(viewW * 0.007)),
                                    fill: d.is_emergency_exit ? '#dc2626' : '#0284c7',
                                    stroke: '#ffffff',
                                    strokeWidth: 2,
                                }, d.door_id || `dr-${idx}`);
                            }),
                            // 3. Fire Safety Symbols
                            showSafety && aiSymbols.map((s, idx) => {
                                if (!Array.isArray(s.position)) return null;
                                return _jsx("rect", {
                                    x: s.position[0] - 6,
                                    y: s.position[1] - 6,
                                    width: 12,
                                    height: 12,
                                    rx: 2,
                                    fill: '#f97316',
                                    stroke: '#ffffff',
                                    strokeWidth: 2,
                                }, s.symbol_id || `sym-${idx}`);
                            }),
                            // 4. Gateway persisted zones (fallback / restricted overlays)
                            zones.map((z) => {
                                const ring = z.polygon_geojson?.coordinates?.[0] || [];
                                if (ring.length < 3) return null;
                                const pts = ring.map((p) => `${p[0]},${p[1]}`).join(' ');
                                return _jsx("polygon", {
                                    points: pts,
                                    fill: z.is_restricted ? "rgba(239,68,68,0.18)" : "rgba(16,185,129,0.12)",
                                    stroke: z.is_restricted ? "#dc2626" : "#059669",
                                    strokeWidth: "3",
                                }, z.id);
                            }),
                            // 5. Live calibrated Vision observations
                            observations.map((o) => _jsx("circle", {
                                cx: o.blueprint_xy[0],
                                cy: o.blueprint_xy[1],
                                r: "10",
                                fill: "#f97316",
                                stroke: "#ffffff",
                                strokeWidth: "3",
                            }, o.id)),
                        ],
                    }),
                ] }),
        }),
    ] });
}

function Metric({ label, value, className = 'text-slate-900' }) {
    return _jsxs("div", { className: "text-center", children: [_jsx("p", { className: `text-lg font-bold ${className}`, children: value }), _jsx("p", { className: "text-xs text-slate-500", children: label })] });
}
