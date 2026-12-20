// Set VITE_ZONE_DETECTOR_API_URL in the deployed website.  The local default
// keeps the development workflow zero-config when the FastAPI server runs here.
export const zoneDetectorUrl = (import.meta.env.VITE_ZONE_DETECTOR_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
async function readJson(response) {
    const body = await response.json().catch(() => ({}));
    if (!response.ok)
        throw new Error(body.detail || body.message || 'Zone detector request failed.');
    return body;
}
export async function processBlueprint(file) {
    const form = new FormData();
    form.append('file', file);
    return readJson(await fetch(`${zoneDetectorUrl}/api/blueprint`, { method: 'POST', body: form }));
}
export async function processBlueprintUrl(url) {
    return readJson(await fetch(`${zoneDetectorUrl}/api/blueprint-url`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
    }));
}
export async function syncCameras(cameras) {
    return readJson(await fetch(`${zoneDetectorUrl}/api/cameras`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cameras),
    }));
}
export async function startDetector() {
    return readJson(await fetch(`${zoneDetectorUrl}/monitor/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
    }));
}
export function detectorMapUrl(refresh = Date.now()) {
    return `${zoneDetectorUrl}/map?t=${refresh}`;
}
