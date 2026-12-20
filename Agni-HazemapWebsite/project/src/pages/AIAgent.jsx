import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Camera, Cpu, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
const quickPrompts = [
    'Analyze safety status of my factory',
    'Show camera anomalies',
    'Check sensor alerts',
    'Generate compliance report',
];
export default function AIAgent() {
    const { user } = useAuth();
    const [messages, setMessages] = useState([
        {
            role: 'ai',
            content: `Hello${user?.email ? `, ${user.email}` : ''}! I'm your AI Agent for industrial safety monitoring. I can analyze your factory's camera feeds, sensor data, and safety compliance. How can I help you today?`,
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef(null);
    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages]);
    const generateResponse = (query) => {
        const q = query.toLowerCase();
        if (q.includes('safety') || q.includes('status')) {
            return 'Based on current monitoring data, your factory safety status is: 2 red zone alerts active, 3 yellow zone warnings, and 15 green zones operating normally. I recommend addressing the red zone alerts in Zone A and Zone C immediately.';
        }
        if (q.includes('camera') || q.includes('anomal')) {
            return 'Camera analysis complete: 22 of 24 cameras are functioning normally. Camera #7 (Entrance) shows intermittent connectivity issues. Camera #15 (Assembly Line B) detected unusual movement patterns — please review the footage.';
        }
        if (q.includes('sensor') || q.includes('alert')) {
            return 'Sensor check: Temperature in Zone A is 38°C (2°C above threshold). Gas sensor in Zone C shows normal levels. Humidity in the storage area is within range. I recommend ventilating Zone A to reduce temperature.';
        }
        if (q.includes('compliance') || q.includes('report')) {
            return 'Compliance report: Your factory meets 94% of safety standards. Areas needing attention: 1 expired fire extinguisher in Zone B, 2 cameras requiring maintenance, and 1 sensor calibration overdue. License is valid until December 2025.';
        }
        return 'I can help you analyze camera feeds, sensor data, safety compliance, and generate reports for your factory. Try asking about safety status, camera anomalies, sensor alerts, or compliance reports.';
    };
    const handleSend = (text) => {
        const msg = text ?? input;
        if (!msg.trim())
            return;
        setMessages((p) => [...p, { role: 'user', content: msg }]);
        setInput('');
        setLoading(true);
        setTimeout(() => {
            setMessages((p) => [...p, { role: 'ai', content: generateResponse(msg) }]);
            setLoading(false);
        }, 800);
    };
    return (_jsxs("div", { className: "mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8", children: [_jsxs("div", { className: "mb-8", children: [_jsxs("h1", { className: "flex items-center gap-2 text-2xl font-bold text-slate-900", children: [_jsx(Bot, { className: "h-7 w-7 text-orange-600" }), " AI Agent"] }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Your intelligent assistant for industrial safety monitoring" })] }), _jsx("div", { className: "mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4", children: quickPrompts.map((prompt) => (_jsx("button", { onClick: () => handleSend(prompt), className: "rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-medium text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800", children: prompt }, prompt))) }), _jsxs("div", { className: "rounded-2xl bg-white shadow-sm", children: [_jsx("div", { ref: scrollRef, className: "h-[400px] overflow-y-auto p-6", children: _jsxs("div", { className: "space-y-4", children: [messages.map((msg, i) => (_jsxs("div", { className: `flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`, children: [_jsx("div", { className: `flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${msg.role === 'ai' ? 'bg-gradient-to-br from-orange-500 to-amber-600' : 'bg-slate-200'}`, children: msg.role === 'ai' ? _jsx(Bot, { className: "h-5 w-5 text-white" }) : _jsx("span", { className: "text-sm font-bold text-slate-600", children: "U" }) }), _jsx("div", { className: `max-w-[75%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'ai' ? 'bg-slate-50 text-slate-800' : 'bg-gradient-to-r from-orange-500 to-amber-600 text-white'}`, children: msg.content })] }, i))), loading && (_jsxs("div", { className: "flex gap-3", children: [_jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-600", children: _jsx(Bot, { className: "h-5 w-5 text-white" }) }), _jsx("div", { className: "flex items-center gap-1 rounded-2xl bg-slate-50 px-4 py-3", children: [0, 1, 2].map((i) => (_jsx("span", { className: "h-2 w-2 animate-bounce rounded-full bg-slate-400", style: { animationDelay: `${i * 150}ms` } }, i))) })] }))] }) }), _jsx("div", { className: "border-t border-slate-200 p-4", children: _jsxs("div", { className: "flex gap-2", children: [_jsx("input", { value: input, onChange: (e) => setInput(e.target.value), onKeyDown: (e) => e.key === 'Enter' && handleSend(), placeholder: "Ask the AI agent about your factory...", className: "flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" }), _jsx("button", { onClick: () => handleSend(), disabled: !input.trim() || loading, className: "flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-105 disabled:opacity-50", children: _jsx(Send, { className: "h-4 w-4" }) })] }) })] }), _jsxs("div", { className: "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3", children: [_jsx(FeatureCard, { icon: _jsx(Camera, {}), title: "Camera Analysis", desc: "AI-powered detection of anomalies in camera feeds", color: "text-cyan-600 bg-cyan-50" }), _jsx(FeatureCard, { icon: _jsx(Cpu, {}), title: "Sensor Monitoring", desc: "Real-time analysis of sensor data and alerts", color: "text-violet-600 bg-violet-50" }), _jsx(FeatureCard, { icon: _jsx(Shield, {}), title: "Compliance Reports", desc: "Automated safety and compliance reporting", color: "text-emerald-600 bg-emerald-50" })] })] }));
}
function FeatureCard({ icon, title, desc, color }) {
    return (_jsxs("div", { className: "rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md", children: [_jsx("div", { className: `mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${color}`, children: icon }), _jsx("h3", { className: "font-semibold text-slate-900", children: title }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: desc })] }));
}
