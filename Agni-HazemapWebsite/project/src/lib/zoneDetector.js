// Bridges existing Workspace blueprint/camera flows onto the unified AGNI Fusion Gateway
// (default http://127.0.0.1:8080) instead of the deprecated port-8000 /api/blueprint mock.
import { agniApiUrl } from '@/lib/agniClient';

export const zoneDetectorUrl = agniApiUrl;

const SUPPORTED_EXTS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'dxf', 'svg']);
let lastBlueprintId = null;

async function readJson(response) {
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(
            body?.error?.message ||
            body?.detail ||
            body?.message ||
            `Blueprint request failed (HTTP ${response.status}).`,
        );
    }
    return body;
}

function getExt(name = '') {
    const idx = name.lastIndexOf('.');
    return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

async function convertImageToPng(file) {
    const imgUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error(`Browser could not decode "${file.name}". Please upload PNG, JPG, PDF, DXF, or SVG.`));
            el.src = imgUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error(`Could not convert "${file.name}" to PNG.`);
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'blueprint';
        return new File([blob], `${baseName}.png`, { type: 'image/png' });
    } finally {
        URL.revokeObjectURL(imgUrl);
    }
}

async function ensureSupportedBlueprintFile(file) {
    const ext = getExt(file?.name);
    if (SUPPORTED_EXTS.has(ext)) return file;
    if (file?.type?.startsWith('image/') || ['webp', 'avif', 'bmp', 'gif'].includes(ext)) {
        return convertImageToPng(file);
    }
    throw new Error(`Unsupported file ".${ext || 'unknown'}". Upload PNG, JPG, WEBP, PDF, DXF, or SVG.`);
}

function classifyRoomZone(roomType = '') {
    const t = String(roomType).toLowerCase();
    if (/(furnace|boiler|chemical|hazard|flammable|gas|solvent|restricted|high)/.test(t)) return 'red';
    if (/(electrical|switchgear|transformer|compressor|generator|machin|welding)/.test(t)) return 'orange';
    if (/(storage|warehouse|loading|dock|bay|corridor|workshop|plant)/.test(t)) return 'yellow';
    return 'green';
}

function mapRoomsPayload(blueprintId, resultsPayload, imageSize) {
    const rawList = Array.isArray(resultsPayload?.rooms) ? resultsPayload.rooms : [];
    const rooms = {};
    const stats = { total: 0, red: 0, orange: 0, yellow: 0, green: 0, high_alert: 0 };

    rawList.forEach((rm, idx) => {
        const label = (rm.name || rm.room_name || rm.room_code || rm.id || `Room ${idx + 1}`).trim();
        const zone = classifyRoomZone(rm.room_type || label);
        const key = rooms[label] ? `${label} (${idx + 1})` : label;
        rooms[key] = {
            zone,
            status: rm.verification_status || 'detected',
            room_type: rm.room_type || 'general',
            room_id: rm.id || rm.room_id || null,
            geometry: rm.geometry || null,
            position: rm.position || null,
            confidence: rm.confidence ?? null,
            alert: zone === 'red',
            camera: null,
        };
        stats.total += 1;
        stats[zone] = (stats[zone] ?? 0) + 1;
        if (zone === 'red') stats.high_alert += 1;
    });

    return {
        success: true,
        blueprint_id: blueprintId,
        rooms,
        statistics: stats,
        imageSize,
        overlay: {
            rooms: rawList.map((rm) => ({ ...rm, zone: classifyRoomZone(rm.room_type || rm.name) })),
            doors: Array.isArray(resultsPayload?.doors) ? resultsPayload.doors : [],
            equipment: Array.isArray(resultsPayload?.equipment) ? resultsPayload.equipment : [],
            safety_symbols: Array.isArray(resultsPayload?.safety_symbols) ? resultsPayload.safety_symbols : [],
        },
        mapUrl: `${agniApiUrl}/api/v1/blueprints/${encodeURIComponent(blueprintId)}/pages/1/image`,
        message: stats.total > 0
            ? `Blueprint processed: detected ${stats.total} room(s) via AGNI Blueprint AI.`
            : 'Blueprint uploaded and processed. No enclosed rooms were auto-detected yet — you can verify or add rooms manually.',
    };
}

async function finalizeBlueprintPipeline(uploaded) {
    const blueprintId = uploaded.blueprint_id;
    if (!blueprintId) {
        throw new Error('Gateway did not return a blueprint_id after upload.');
    }
    lastBlueprintId = blueprintId;

    // 2. Trigger OCR + structural + room extraction pipeline
    await readJson(
        await fetch(`${agniApiUrl}/api/v1/blueprints/${encodeURIComponent(blueprintId)}/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ force_reprocess: false }),
        }),
    );

    // 3. Retrieve full structured extraction (rooms + polygons + doors + safety symbols)
    const resultsPayload = await readJson(
        await fetch(`${agniApiUrl}/api/v1/blueprints/${encodeURIComponent(blueprintId)}/results`),
    );
    const imageSize = (uploaded.image_width && uploaded.image_height)
        ? { width: uploaded.image_width, height: uploaded.image_height }
        : null;
    return mapRoomsPayload(blueprintId, resultsPayload, imageSize);
}

export async function processBlueprint(file) {
    const uploadFile = await ensureSupportedBlueprintFile(file);
    const form = new FormData();
    form.append('file', uploadFile);
    form.append('factory_id', 'factory_001');
    form.append('floor_id', 'floor_01');
    form.append('units', 'unknown');

    // 1. Upload through AGNI Gateway -> Agni_Blueprint (8001)
    const uploaded = await readJson(
        await fetch(`${agniApiUrl}/api/v1/blueprints/upload`, { method: 'POST', body: form }),
    );
    return finalizeBlueprintPipeline(uploaded);
}

export async function processBlueprintUrl(url) {
    // Fetch server-side through AGNI Gateway to avoid browser CORS blocks on CDNs (e.g., pinimg, slidesharecdn)
    const uploaded = await readJson(
        await fetch(`${agniApiUrl}/api/v1/blueprints/upload-url`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: url.trim(),
                factory_id: 'factory_001',
                floor_id: 'floor_01',
                units: 'unknown',
            }),
        }),
    );
    return finalizeBlueprintPipeline(uploaded);
}

export async function syncCameras(cameras = []) {
    let added = 0;
    const errors = [];
    for (let i = 0; i < cameras.length; i += 1) {
        const cam = cameras[i];
        const source = (cam.cloud_url || '').trim();
        if (!source) continue;
        const sourceType = source.toLowerCase().startsWith('rtsp://') ? 'rtsp' : 'file';
        try {
            await readJson(await fetch(`${agniApiUrl}/api/v1/vision/cameras/connect`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    camera_id: cam.camera_name?.replace(/[^a-zA-Z0-9_-]/g, '_') || `CAM_${i + 1}`,
                    name: cam.camera_name || `Camera ${i + 1}`,
                    zone: cam.location || 'GENERAL_FLOOR',
                    source_type: sourceType,
                    source,
                }),
            }));
            added += 1;
        } catch (err) {
            errors.push(err instanceof Error ? err.message : 'Camera sync failed');
        }
    }
    return {
        success: added > 0 || errors.length === 0,
        added,
        message: added > 0
            ? `Synced ${added} camera(s) to AGNI Vision AI.`
            : (errors[0] || 'No camera streams to sync.'),
    };
}

export async function startDetector() {
    const res = await readJson(await fetch(`${agniApiUrl}/api/v1/vision/cameras`));
    const list = Array.isArray(res?.cameras) ? res.cameras : [];
    return {
        started: list.map((c) => c.camera_id),
        message: list.length > 0
            ? `Monitoring active on ${list.length} camera(s) via AGNI Vision AI.`
            : 'AGNI Vision AI is online. Connect an RTSP/video camera stream to begin live detection.',
    };
}

export function detectorMapUrl(refresh = Date.now(), blueprintIdOverride = null) {
    const bpId = blueprintIdOverride || lastBlueprintId;
    if (bpId) {
        return `${agniApiUrl}/api/v1/blueprints/${encodeURIComponent(bpId)}/pages/1/image?t=${refresh}`;
    }
    return `${agniApiUrl}/api/v1/vision/blueprint/render?floor_id=BLDG_A_F1&t=${refresh}`;
}

const WS_BP_CACHE_PREFIX = 'agni_ws_blueprint_v1:';

export function saveWorkspaceBlueprint(workspaceId, blueprintResult) {
    if (!workspaceId || !blueprintResult?.blueprint_id) return;
    try {
        localStorage.setItem(`${WS_BP_CACHE_PREFIX}${workspaceId}`, JSON.stringify({
            blueprint_id: blueprintResult.blueprint_id,
            imageSize: blueprintResult.imageSize || null,
            statistics: blueprintResult.statistics || null,
            savedAt: Date.now(),
        }));
    } catch {
        // Ignore storage quota errors
    }
}

export function loadWorkspaceBlueprint(workspaceId) {
    if (!workspaceId) return null;
    try {
        const raw = localStorage.getItem(`${WS_BP_CACHE_PREFIX}${workspaceId}`);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export async function fetchBlueprintResults(blueprintId, imageSize = null) {
    const resultsPayload = await readJson(
        await fetch(`${agniApiUrl}/api/v1/blueprints/${encodeURIComponent(blueprintId)}/results`),
    );
    lastBlueprintId = blueprintId;
    return mapRoomsPayload(blueprintId, resultsPayload, imageSize);
}

function extractFilenameCandidates(url = '') {
    const raw = String(url).split('?')[0].split('/').pop() || '';
    const decoded = decodeURIComponent(raw);
    const out = new Set([decoded, raw].filter(Boolean));
    // Strip our NewWorkspaceModal timestamp prefix: "blueprint-1798007611-filename.jpg"
    const stripped = decoded.replace(/^(blueprint|license|image)-\d+-/i, '');
    if (stripped) out.add(stripped);
    return Array.from(out).map((s) => s.toLowerCase());
}

export async function resolveBlueprintOverlay(workspaceId, blueprintUrl) {
    // 1. Check cached blueprint_id saved when the workspace was created/edited
    const cached = loadWorkspaceBlueprint(workspaceId);
    if (cached?.blueprint_id) {
        try {
            return await fetchBlueprintResults(cached.blueprint_id, cached.imageSize || null);
        } catch {
            // Cached ID no longer exists in Blueprint AI — fall through to lookup
        }
    }

    // 2. Match existing processed blueprint in Blueprint AI by filename
    if (blueprintUrl) {
        try {
            const listRes = await readJson(await fetch(`${agniApiUrl}/api/v1/blueprints?limit=200`));
            const items = Array.isArray(listRes?.items) ? listRes.items : [];
            const candidates = extractFilenameCandidates(blueprintUrl);
            const match = items.find((item) => {
                const name = String(item.original_filename || '').toLowerCase();
                return item.status === 'stage_5_reconstructed' && name && candidates.some((c) => c === name || c.endsWith(name) || name.endsWith(c));
            });
            if (match?.blueprint_id) {
                const result = await fetchBlueprintResults(match.blueprint_id, null);
                saveWorkspaceBlueprint(workspaceId, result);
                return result;
            }
        } catch {
            // Continue to upload-url fallback
        }

        // 3. Process the blueprint URL through Gateway (server-side, no CORS)
        const result = await processBlueprintUrl(blueprintUrl);
        saveWorkspaceBlueprint(workspaceId, result);
        return result;
    }

    return null;
}
