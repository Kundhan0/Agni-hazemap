import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deriveAgniWsUrl,
  getEventStreamPreview,
  getGatewayHealth,
} from '@/lib/agniClient';

const MAX_EVENTS = 50;
const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 30000;
const POLL_INTERVAL_MS = 10000;

export function useAgniStream({ accessToken = null, enabled = true } = {}) {
  const [status, setStatus] = useState('connecting'); // connecting | live | reconnecting | polling | offline
  const [health, setHealth] = useState(null);
  const [events, setEvents] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const wsRef = useRef(null);
  const retryRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const pollTimerRef = useRef(null);
  const pingTimerRef = useRef(null);
  const unmountedRef = useRef(false);

  const pushEvent = useCallback((evt) => {
    if (!evt || typeof evt !== 'object') return;
    setEvents((prev) => {
      const id = evt.event_id;
      if (id && prev.some((p) => p.event_id === id)) return prev;
      return [evt, ...prev].slice(0, MAX_EVENTS);
    });
    setLastUpdated(new Date().toISOString());
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await getGatewayHealth(accessToken);
      if (!unmountedRef.current) {
        setHealth(h);
        setLastUpdated(new Date().toISOString());
      }
      return true;
    } catch {
      if (!unmountedRef.current) {
        setHealth(null);
      }
      return false;
    }
  }, [accessToken]);

  const pollFallback = useCallback(async () => {
    const ok = await refreshHealth();
    if (!ok) {
      if (!unmountedRef.current) setStatus('offline');
      return;
    }
    try {
      const preview = await getEventStreamPreview(25, accessToken);
      if (!unmountedRef.current && Array.isArray(preview?.events)) {
        setEvents((prev) => {
          const merged = [...preview.events, ...prev];
          const seen = new Set();
          const out = [];
          for (const e of merged) {
            const k = e.event_id || `${e.event_type}:${e.timestamp}`;
            if (seen.has(k)) continue;
            seen.add(k);
            out.push(e);
            if (out.length >= MAX_EVENTS) break;
          }
          return out;
        });
      }
      if (!unmountedRef.current) setStatus('polling');
    } catch {
      if (!unmountedRef.current) setStatus('polling');
    }
  }, [accessToken, refreshHealth]);

  useEffect(() => {
    if (!enabled) return undefined;
    unmountedRef.current = false;

    const clearTimers = () => {
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
      if (pingTimerRef.current) window.clearInterval(pingTimerRef.current);
      reconnectTimerRef.current = null;
      pollTimerRef.current = null;
      pingTimerRef.current = null;
    };

    const startPolling = () => {
      if (pollTimerRef.current) return;
      pollFallback();
      pollTimerRef.current = window.setInterval(pollFallback, POLL_INTERVAL_MS);
    };

    const connectWs = () => {
      if (unmountedRef.current) return;
      try {
        const ws = new WebSocket(deriveAgniWsUrl(accessToken));
        wsRef.current = ws;

        ws.onopen = () => {
          if (unmountedRef.current) return;
          retryRef.current = 0;
          setStatus('live');
          if (pollTimerRef.current) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          refreshHealth();
          pingTimerRef.current = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 20000);
        };

        ws.onmessage = (msgEvent) => {
          if (unmountedRef.current) return;
          try {
            const payload = JSON.parse(msgEvent.data);
            if (payload.type === 'welcome' || payload.type === 'pong' || payload.type === 'heartbeat' || payload.type === 'ack') {
              return;
            }
            if (payload.event_type) {
              pushEvent(payload);
            }
          } catch {
            // ignore malformed frame safely
          }
        };

        ws.onclose = () => {
          if (unmountedRef.current) return;
          if (pingTimerRef.current) {
            window.clearInterval(pingTimerRef.current);
            pingTimerRef.current = null;
          }
          retryRef.current += 1;
          if (retryRef.current >= 2) {
            startPolling();
          } else {
            setStatus('reconnecting');
          }
          const delay = Math.min(BASE_BACKOFF_MS * 2 ** (retryRef.current - 1), MAX_BACKOFF_MS);
          const jitter = Math.floor(Math.random() * 400);
          reconnectTimerRef.current = window.setTimeout(connectWs, delay + jitter);
        };

        ws.onerror = () => {
          // onclose handles reconnect + polling fallback cleanly
        };
      } catch {
        startPolling();
      }
    };

    connectWs();

    return () => {
      unmountedRef.current = true;
      clearTimers();
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [accessToken, enabled, pollFallback, pushEvent, refreshHealth]);

  return { status, health, events, lastUpdated, refreshHealth };
}
