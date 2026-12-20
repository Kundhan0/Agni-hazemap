import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { AlertTriangle, Camera, MapPin } from 'lucide-react';
import { detectorMapUrl } from '@/lib/zoneDetector';
const zoneStyle = {
    red: 'bg-red-100 text-red-700', orange: 'bg-orange-100 text-orange-700',
    yellow: 'bg-amber-100 text-amber-700', green: 'bg-emerald-100 text-emerald-700',
    high_alert: 'bg-red-200 text-red-900',
};
export default function BlueprintViewer({ blueprintUrl, rooms = {}, stats, mapUpdatedAt }) {
    const entries = Object.entries(rooms);
    const [mapTick, setMapTick] = useState(Date.now());
    useEffect(() => {
        if (!mapUpdatedAt)
            return;
        setMapTick(Date.now());
        const timer = window.setInterval(() => setMapTick(Date.now()), 5000);
        return () => window.clearInterval(timer);
    }, [mapUpdatedAt]);
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid gap-4 lg:grid-cols-2", children: [blueprintUrl && _jsx(MapPanel, { title: "Uploaded blueprint", imageUrl: blueprintUrl }), mapUpdatedAt && _jsx(MapPanel, { title: "Live factory hazard map", imageUrl: detectorMapUrl(mapTick) })] }), stats && (_jsxs("div", { className: "grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-5", children: [_jsx(Metric, { label: "Rooms", value: stats.total ?? entries.length }), _jsx(Metric, { label: "Red", value: stats.red ?? 0, className: "text-red-600" }), _jsx(Metric, { label: "Orange", value: stats.orange ?? 0, className: "text-orange-600" }), _jsx(Metric, { label: "Yellow", value: stats.yellow ?? 0, className: "text-amber-600" }), _jsx(Metric, { label: "Green", value: stats.green ?? 0, className: "text-emerald-600" })] })), entries.length > 0 && (_jsxs("div", { className: "rounded-xl border border-slate-200 bg-white", children: [_jsxs("div", { className: "flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800", children: [_jsx(MapPin, { className: "h-4 w-4 text-blue-600" }), " Detected rooms (", entries.length, ")"] }), _jsx("div", { className: "divide-y divide-slate-100", children: entries.map(([name, room]) => (_jsxs("div", { className: "flex items-center justify-between gap-3 px-4 py-3 text-sm", children: [_jsx("span", { className: "font-medium text-slate-800", children: name }), _jsxs("span", { className: "flex items-center gap-2", children: [room.camera && _jsx(Camera, { className: "h-4 w-4 text-cyan-600", "aria-label": "Camera assigned" }), room.alert && _jsx(AlertTriangle, { className: "h-4 w-4 text-red-600", "aria-label": "Alert" }), _jsx("span", { className: `rounded-full px-2 py-1 text-xs font-semibold capitalize ${zoneStyle[room.zone] ?? 'bg-slate-100 text-slate-700'}`, children: room.zone.replace('_', ' ') })] })] }, name))) })] }))] }));
}
function MapPanel({ title, imageUrl }) {
    return _jsxs("div", { className: "overflow-hidden rounded-xl border border-slate-200 bg-white", children: [_jsx("p", { className: "border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800", children: title }), _jsx("div", { className: "aspect-video bg-slate-50", children: _jsx("img", { src: imageUrl, alt: title, className: "h-full w-full object-contain p-3" }) })] });
}
function Metric({ label, value, className = 'text-slate-900' }) {
    return _jsxs("div", { className: "text-center", children: [_jsx("p", { className: `text-lg font-bold ${className}`, children: value }), _jsx("p", { className: "text-xs text-slate-500", children: label })] });
}
