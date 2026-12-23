import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle, Bell, CheckCircle2, Info, ShieldAlert, Wifi, WifiOff, X } from 'lucide-react';

const severityStyle = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  low: 'bg-sky-100 text-sky-700 border-sky-200',
  info: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  unknown: 'bg-slate-100 text-slate-600 border-slate-200',
};

const originLabel = {
  real_sensor: 'Real Sensor',
  ai_prediction: 'AI Prediction',
  verified_source: 'Verified',
  synthetic_demo: 'Synthetic Demo',
  test: 'Test',
};

export default function AlertsDrawer({ open, onClose, events = [], streamStatus = 'offline', health = null }) {
  if (!open) return null;

  const services = health?.services || {};
  const statusOnline = streamStatus === 'live' || streamStatus === 'polling';

  return _jsxs("div", {
    className: "fixed inset-0 z-50 flex justify-end",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "AGNI Live Safety Alerts",
    children: [
      _jsx("div", {
        className: "absolute inset-0 bg-black/40 backdrop-blur-[2px]",
        onClick: onClose,
      }),
      _jsxs("aside", {
        className: "relative flex h-full w-full max-w-md flex-col bg-[#f7f5f0] shadow-2xl",
        children: [
          _jsxs("div", {
            className: "flex items-center justify-between border-b border-white/10 bg-[#171817] px-5 py-4 text-white",
            children: [
              _jsxs("div", {
                className: "flex items-center gap-2.5",
                children: [
                  _jsx(Bell, { className: "h-5 w-5 text-orange-400" }),
                  _jsxs("div", {
                    children: [
                      _jsx("h2", { className: "text-sm font-semibold", children: "Live Safety Alerts" }),
                      _jsxs("p", {
                        className: "flex items-center gap-1.5 text-[11px] text-stone-400",
                        children: [
                          statusOnline
                            ? _jsx(Wifi, { className: "h-3 w-3 text-emerald-400" })
                            : _jsx(WifiOff, { className: "h-3 w-3 text-amber-400" }),
                          streamStatus === 'live'
                            ? 'WebSocket live'
                            : streamStatus === 'polling'
                              ? 'REST fallback polling'
                              : streamStatus === 'reconnecting'
                                ? 'Reconnecting...'
                                : 'Gateway offline',
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              _jsx("button", {
                type: "button",
                onClick: onClose,
                className: "rounded-lg p-1.5 text-stone-300 transition hover:bg-white/10 hover:text-white",
                "aria-label": "Close alerts drawer",
                children: _jsx(X, { className: "h-5 w-5" }),
              }),
            ],
          }),
          Object.keys(services).length > 0 && _jsxs("div", {
            className: "grid grid-cols-2 gap-2 border-b border-slate-200 bg-white px-4 py-3 text-xs",
            children: Object.entries(services).map(([name, info]) => _jsxs("div", {
              className: "flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5",
              children: [
                _jsx("span", { className: "font-medium text-slate-600", children: name.replace('_ai', '') }),
                _jsxs("span", {
                  className: `inline-flex items-center gap-1 font-semibold ${
                    info?.status === 'healthy' ? 'text-emerald-600' : 'text-amber-600'
                  }`,
                  children: [
                    info?.status === 'healthy'
                      ? _jsx(CheckCircle2, { className: "h-3 w-3" })
                      : _jsx(AlertTriangle, { className: "h-3 w-3" }),
                    info?.status || 'unknown',
                  ],
                }),
              ],
            }, name)),
          }),
          _jsxs("div", {
            className: "flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-amber-800",
            children: [
              _jsx(ShieldAlert, { className: "h-3.5 w-3.5 shrink-0" }),
              _jsx("span", { children: "Advisory only. Verify on site before taking safety-critical action." }),
            ],
          }),
          _jsx("div", {
            className: "flex-1 overflow-y-auto p-4",
            children: events.length === 0
              ? _jsxs("div", {
                className: "mt-12 rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 text-center",
                children: [
                  _jsx(Info, { className: "mx-auto h-8 w-8 text-slate-300" }),
                  _jsx("p", { className: "mt-3 text-sm font-semibold text-slate-700", children: "No live alerts" }),
                  _jsx("p", {
                    className: "mt-1 text-xs text-slate-500",
                    children: statusOnline
                      ? "Connected to AGNI Fusion Hub. New events will appear here automatically."
                      : "Start the AGNI Gateway backend to stream live safety events.",
                  }),
                ],
              })
              : _jsx("div", {
                className: "space-y-3",
                children: events.map((ev, idx) => {
                  const sev = (ev.severity || 'unknown').toLowerCase();
                  const origin = ev.data_origin || ev.data?.data_origin || 'ai_prediction';
                  const ts = ev.occurred_at || ev.received_at || ev.timestamp;
                  return _jsxs("div", {
                    className: "rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm",
                    children: [
                      _jsxs("div", {
                        className: "flex flex-wrap items-center justify-between gap-2",
                        children: [
                          _jsx("span", {
                            className: `rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${severityStyle[sev] || severityStyle.unknown}`,
                            children: sev,
                          }),
                          _jsx("span", {
                            className: "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600",
                            children: originLabel[origin] || origin,
                          }),
                        ],
                      }),
                      _jsx("p", {
                        className: "mt-2 text-xs font-semibold text-slate-900",
                        children: (ev.event_type || 'EVENT').replaceAll('_', ' '),
                      }),
                      _jsxs("div", {
                        className: "mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500",
                        children: [
                          ev.source_service && _jsxs("span", { children: ["Source: ", ev.source_service] }),
                          ev.camera_id && _jsxs("span", { children: ["Cam: ", ev.camera_id] }),
                          typeof ev.confidence === 'number' && _jsxs("span", { children: ["Conf: ", `${Math.round(ev.confidence * 100)}%`] }),
                        ],
                      }),
                      ts && _jsx("p", {
                        className: "mt-1.5 text-[10px] text-slate-400",
                        children: new Date(ts).toLocaleString(),
                      }),
                    ],
                  }, ev.event_id || `${ev.event_type}-${idx}`);
                }),
              }),
          }),
        ],
      }),
    ],
  });
}
