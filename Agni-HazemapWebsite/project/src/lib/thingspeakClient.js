// Live ThingSpeak channel feed fetcher (CORS-enabled by api.thingspeak.com)

const LS_PREFIX = 'agni_sensor_ts_v1:';

function storageKey(workspaceId, sensorName) {
    return `${LS_PREFIX}${String(workspaceId || '').trim()}:${String(sensorName || '').trim().toLowerCase()}`;
}

export function saveLocalThingSpeakConfig(workspaceId, sensorName, channelId, apiKey) {
    if (!workspaceId || !sensorName) return;
    const ch = String(channelId || '').trim();
    const key = String(apiKey || '').trim();
    try {
        if (!ch && !key) {
            localStorage.removeItem(storageKey(workspaceId, sensorName));
            return;
        }
        localStorage.setItem(storageKey(workspaceId, sensorName), JSON.stringify({
            thingspeak_channel_id: ch,
            thingspeak_api_key: key,
            savedAt: Date.now(),
        }));
    } catch {
        // Ignore storage quota errors
    }
}

export function loadLocalThingSpeakConfig(workspaceId, sensorName) {
    if (!workspaceId || !sensorName) return null;
    try {
        const raw = localStorage.getItem(storageKey(workspaceId, sensorName));
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function parseThingSpeakConfig(sensor, workspaceId) {
    const local = loadLocalThingSpeakConfig(workspaceId, sensor?.sensor_name);
    let channelId = String(sensor?.thingspeak_channel_id || local?.thingspeak_channel_id || '').trim();
    let apiKey = String(sensor?.thingspeak_api_key || local?.thingspeak_api_key || '').trim();

    if (!channelId && !apiKey) return { state: 'unconfigured', channelId: '', apiKey: '' };

    // Support pasting a full ThingSpeak feed/channel URL into the API key field
    if (apiKey.startsWith('http://') || apiKey.startsWith('https://')) {
        try {
            const parsed = new URL(apiKey);
            const match = parsed.pathname.match(/\/channels\/(\d+)/i);
            if (match?.[1]) channelId = match[1];
            const urlKey = parsed.searchParams.get('api_key') || '';
            apiKey = urlKey;
        } catch {
            // Fall through to validation
        }
    }

    // Support pasting "CHANNEL_ID:READ_API_KEY" or "CHANNEL_ID,READ_API_KEY"
    if (!channelId && /^\d+\s*[:,]\s*[A-Za-z0-9]+$/.test(apiKey)) {
        const [ch, k] = apiKey.split(/\s*[:,]\s*/);
        channelId = ch.trim();
        apiKey = k.trim();
    }

    if (!channelId) {
        return { state: 'needs_channel_id', channelId: '', apiKey };
    }
    if (!/^\d+$/.test(channelId)) {
        return { state: 'invalid_channel', channelId, apiKey };
    }
    return { state: 'ready', channelId, apiKey };
}

export async function fetchThingSpeakLatest({ channelId, apiKey }) {
    const params = new URLSearchParams({ results: '5' });
    if (apiKey) params.set('api_key', apiKey);
    const url = `https://api.thingspeak.com/channels/${encodeURIComponent(channelId)}/feeds.json?${params.toString()}`;

    const resp = await fetch(url);
    if (!resp.ok) {
        if (resp.status === 400 || resp.status === 404) {
            throw new Error(`Channel ${channelId} not found or API key rejected (HTTP ${resp.status}).`);
        }
        throw new Error(`ThingSpeak returned HTTP ${resp.status}.`);
    }
    const data = await resp.json();
    const channel = data?.channel || {};
    const feeds = Array.isArray(data?.feeds) ? data.feeds : [];
    if (feeds.length === 0) {
        return {
            ok: true,
            channelId,
            channelName: channel.name || `Channel ${channelId}`,
            updatedAt: channel.updated_at || null,
            entryId: null,
            fields: [],
        };
    }

    const latest = feeds[feeds.length - 1];
    const fields = [];
    for (let i = 1; i <= 8; i += 1) {
        const key = `field${i}`;
        const label = channel[key];
        const value = latest[key];
        if (label || (value !== null && value !== undefined && value !== '')) {
            fields.push({
                key,
                label: label || `Field ${i}`,
                value: value !== null && value !== undefined && value !== '' ? String(value) : null,
            });
        }
    }

    return {
        ok: true,
        channelId,
        channelName: channel.name || `Channel ${channelId}`,
        updatedAt: latest.created_at || channel.updated_at || null,
        entryId: latest.entry_id ?? null,
        fields: fields.filter((f) => f.value !== null),
    };
}

export function formatRelativeTime(isoString) {
    if (!isoString) return '';
    const diffSec = Math.max(0, Math.round((Date.now() - new Date(isoString).getTime()) / 1000));
    if (!Number.isFinite(diffSec)) return '';
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
}
