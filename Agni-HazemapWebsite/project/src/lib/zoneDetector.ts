export type DetectorRoom = {
  zone: string;
  status: string;
  camera?: string | null;
  alert?: string | null;
  rect?: [number, number, number, number];
};

export type DetectorStats = {
  total?: number;
  red?: number;
  orange?: number;
  yellow?: number;
  green?: number;
  high_alert?: number;
};

export type BlueprintResult = {
  success: boolean;
  rooms: Record<string, DetectorRoom>;
  statistics: DetectorStats;
  message: string;
};

// Set VITE_ZONE_DETECTOR_API_URL in the deployed website.  The local default
// keeps the development workflow zero-config when the FastAPI server runs here.
export const zoneDetectorUrl = (import.meta.env.VITE_ZONE_DETECTOR_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || body.message || 'Zone detector request failed.');
  return body as T;
}

export async function processBlueprint(file: File): Promise<BlueprintResult> {
  const form = new FormData();
  form.append('file', file);
  return readJson<BlueprintResult>(await fetch(`${zoneDetectorUrl}/api/blueprint`, { method: 'POST', body: form }));
}

export async function processBlueprintUrl(url: string): Promise<BlueprintResult> {
  return readJson<BlueprintResult>(await fetch(`${zoneDetectorUrl}/api/blueprint-url`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
  }));
}

export async function syncCameras(cameras: Array<{ camera_name: string; location: string; cloud_url: string }>) {
  return readJson<{ success: boolean; added: number; message: string }>(await fetch(`${zoneDetectorUrl}/api/cameras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cameras),
  }));
}

export async function startDetector() {
  return readJson<{ started: string[]; already_running?: string[]; message: string }>(await fetch(`${zoneDetectorUrl}/monitor/start`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
  }));
}

export function detectorMapUrl(refresh = Date.now()) {
  return `${zoneDetectorUrl}/map?t=${refresh}`;
}
