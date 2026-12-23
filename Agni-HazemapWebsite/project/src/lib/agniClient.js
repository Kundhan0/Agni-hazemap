// Unified API client for the AGNI Fusion Gateway (single public backend entry point).
// Only public build-time URLs are read here — NEVER put LLM keys, service keys,
// or Supabase service-role secrets in frontend environment variables.

export const agniApiUrl = (
  import.meta.env.VITE_AGNI_API_URL || 'http://127.0.0.1:8080'
).replace(/\/$/, '');

export function deriveAgniWsUrl(token) {
  const configured = (import.meta.env.VITE_AGNI_WS_URL || '').trim();
  const base = configured
    ? configured.replace(/\/$/, '')
    : `${agniApiUrl.replace(/^http/, 'ws')}/ws/fusion`;
  if (!token) return base;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}token=${encodeURIComponent(token)}`;
}

async function requestJson(path, options = {}, accessToken = null) {
  const headers = {
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  };

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 12000;
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${agniApiUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg =
        body?.error?.message ||
        body?.detail ||
        body?.message ||
        `Gateway request failed (HTTP ${response.status}).`;
      const err = new Error(msg);
      err.status = response.status;
      err.code = body?.error?.code;
      throw err;
    }
    return body;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('AGNI Gateway request timed out.');
      timeoutErr.offline = true;
      throw timeoutErr;
    }
    if (!err.status) {
      err.offline = true;
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function getGatewayHealth(accessToken = null) {
  return requestJson('/api/v1/health', { timeoutMs: 4000 }, accessToken);
}

export async function getFusionStatus(accessToken = null) {
  return requestJson('/api/v1/fusion/status', { timeoutMs: 4000 }, accessToken);
}

export async function operatorChat(
  { message, conversationId = null, operatorId = 'operator-console', categoryFilter = null },
  accessToken = null,
) {
  const payload = {
    message,
    operator_id: operatorId,
    ...(conversationId ? { conversation_id: conversationId } : {}),
    ...(categoryFilter ? { category_filter: categoryFilter } : {}),
  };
  return requestJson(
    '/api/v1/operator/chat',
    { method: 'POST', body: JSON.stringify(payload), timeoutMs: 45000 },
    accessToken,
  );
}

export async function getFireAssessments(params = {}, accessToken = null) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return requestJson(`/api/v1/fire/assessments${qs ? `?${qs}` : ''}`, { timeoutMs: 6000 }, accessToken);
}

export async function getFireDetections(params = {}, accessToken = null) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return requestJson(`/api/v1/fire/detections${qs ? `?${qs}` : ''}`, { timeoutMs: 6000 }, accessToken);
}

export async function getVisionCameras(accessToken = null) {
  return requestJson('/api/v1/vision/cameras', { timeoutMs: 6000 }, accessToken);
}

export async function getVisionMetrics(accessToken = null) {
  return requestJson('/api/v1/vision/metrics', { timeoutMs: 5000 }, accessToken);
}

export async function getVisionDetections(cameraId = null, accessToken = null) {
  const qs = cameraId ? `?camera_id=${encodeURIComponent(cameraId)}` : '';
  return requestJson(`/api/v1/vision/detections${qs}`, { timeoutMs: 6000 }, accessToken);
}

export async function getSpatialObservations(params = {}, accessToken = null) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return requestJson(`/api/v1/spatial/observations${qs ? `?${qs}` : ''}`, { timeoutMs: 6000 }, accessToken);
}

export async function getZones(params = {}, accessToken = null) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return requestJson(`/api/v1/zones${qs ? `?${qs}` : ''}`, { timeoutMs: 6000 }, accessToken);
}

export async function getRooms(params = {}, accessToken = null) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return requestJson(`/api/v1/rooms${qs ? `?${qs}` : ''}`, { timeoutMs: 6000 }, accessToken);
}

export async function getEventStreamPreview(limit = 30, accessToken = null) {
  return requestJson(`/api/v1/events/stream-preview?limit=${limit}`, { timeoutMs: 5000 }, accessToken);
}

export function visionSnapshotUrl(cameraId) {
  return `${agniApiUrl}/api/v1/vision/cameras/${encodeURIComponent(cameraId)}/snapshot?t=${Date.now()}`;
}
