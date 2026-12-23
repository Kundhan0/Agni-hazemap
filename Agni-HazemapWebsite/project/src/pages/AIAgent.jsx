import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Camera, Cpu, Shield, Wifi, WifiOff, BookOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { operatorChat } from '@/lib/agniClient';

const quickPrompts = [
    'Analyze safety status of my factory',
    'Show camera anomalies',
    'Check sensor alerts',
    'Generate compliance report',
];

export default function AIAgent({ streamStatus = 'offline' }) {
    const { user, session } = useAuth();
    const [messages, setMessages] = useState([
        {
            role: 'ai',
            content: `Hello${user?.email ? `, ${user.email}` : ''}! I'm your AI Agent for industrial safety monitoring. I can analyze your factory's live camera feeds, sensor data, and safety compliance through the AGNI Fusion Gateway. How can I help you today?`,
        },
    ]);
    const [conversationId, setConversationId] = useState(null);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (text) => {
        const msg = (text ?? input).trim();
        if (!msg || loading)
            return;
        setMessages((p) => [...p, { role: 'user', content: msg }]);
        setInput('');
        setLoading(true);
        try {
            const resp = await operatorChat(
                {
                    message: msg,
                    conversationId,
                    operatorId: user?.id || user?.email || 'operator-console',
                },
                session?.access_token ?? null,
            );
            if (resp?.conversation_id) {
                setConversationId(resp.conversation_id);
            }
            setMessages((p) => [
                ...p,
                {
                    role: 'ai',
                    content: resp?.answer || 'No response returned by Operator AI.',
                    citations: Array.isArray(resp?.citations) ? resp.citations : [],
                    sourceTypes: Array.isArray(resp?.source_types) ? resp.source_types : [],
                    fallbackUsed: Boolean(resp?.fallback_used),
                    safetyNotice: resp?.safety_notice || 'Advisory only. Verify on site before taking safety-critical action.',
                },
            ]);
        } catch (err) {
            setMessages((p) => [
                ...p,
                {
                    role: 'ai',
                    error: true,
                    content: err?.offline
                        ? 'AGNI Fusion Gateway is currently offline. Start your local backend stack (ports 8001–8004 + 8080) or check VITE_AGNI_API_URL. I will never fabricate factory status when disconnected.'
                        : (err?.message || 'Unable to reach Operator AI.'),
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const online = streamStatus === 'live' || streamStatus === 'polling';

    return (_jsxs("div", { className: "mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8", children: [
        _jsxs("div", { className: "mb-8 flex flex-wrap items-start justify-between gap-3", children: [
            _jsxs("div", { children: [
                _jsxs("h1", { className: "flex items-center gap-2 text-2xl font-bold text-slate-900", children: [_jsx(Bot, { className: "h-7 w-7 text-orange-600" }), " AI Agent"] }),
                _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Your intelligent assistant for industrial safety monitoring" }),
            ] }),
            _jsxs("span", {
                className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${online ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`,
                children: [
                    online ? _jsx(Wifi, { className: "h-3.5 w-3.5" }) : _jsx(WifiOff, { className: "h-3.5 w-3.5" }),
                    online ? 'Gateway Connected' : 'Gateway Offline',
                ],
            }),
        ] }),
        _jsx("div", { className: "mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4", children: quickPrompts.map((prompt) => (_jsx("button", { onClick: () => handleSend(prompt), disabled: loading, className: "rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-medium text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 disabled:opacity-50", children: prompt }, prompt))) }),
        _jsxs("div", { className: "rounded-2xl bg-white shadow-sm", children: [
            _jsx("div", { ref: scrollRef, className: "h-[400px] overflow-y-auto p-6", children: _jsxs("div", { className: "space-y-4", children: [
                messages.map((msg, i) => (_jsxs("div", { className: `flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`, children: [
                    _jsx("div", { className: `flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${msg.role === 'ai' ? 'bg-gradient-to-br from-orange-500 to-amber-600' : 'bg-slate-200'}`, children: msg.role === 'ai' ? _jsx(Bot, { className: "h-5 w-5 text-white" }) : _jsx("span", { className: "text-sm font-bold text-slate-600", children: "U" }) }),
                    _jsxs("div", { className: `max-w-[78%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'ai' ? (msg.error ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'bg-slate-50 text-slate-800') : 'bg-gradient-to-r from-orange-500 to-amber-600 text-white'}`, children: [
                        _jsx("div", { className: "whitespace-pre-wrap leading-relaxed", children: msg.content }),
                        msg.role === 'ai' && (msg.sourceTypes?.length > 0 || msg.fallbackUsed) && _jsxs("div", { className: "mt-2.5 flex flex-wrap gap-1.5", children: [
                            msg.fallbackUsed && _jsx("span", { className: "rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700", children: "Grounded Local Synthesis" }),
                            ...(msg.sourceTypes || []).slice(0, 4).map((st) => _jsx("span", { className: "rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-800", children: st.replaceAll('_', ' ') }, st)),
                        ] }),
                        msg.role === 'ai' && msg.citations?.length > 0 && _jsxs("div", { className: "mt-2.5 border-t border-slate-200 pt-2", children: [
                            _jsxs("p", { className: "mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500", children: [_jsx(BookOpen, { className: "h-3 w-3" }), " Sources (", msg.citations.length, ")"] }),
                            _jsx("div", { className: "flex flex-wrap gap-1.5", children: msg.citations.slice(0, 4).map((c, ci) => _jsx("span", { className: "rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-600", children: c.title || c.source || c.chunk_id || `Ref ${ci + 1}` }, ci)) }),
                        ] }),
                        msg.role === 'ai' && msg.safetyNotice && _jsx("p", { className: "mt-2 text-[10px] italic text-slate-400", children: msg.safetyNotice }),
                    ] }),
                ] }, i))),
                loading && (_jsxs("div", { className: "flex gap-3", children: [
                    _jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-600", children: _jsx(Bot, { className: "h-5 w-5 text-white" }) }),
                    _jsx("div", { className: "flex items-center gap-1 rounded-2xl bg-slate-50 px-4 py-3", children: [0, 1, 2].map((i) => (_jsx("span", { className: "h-2 w-2 animate-bounce rounded-full bg-slate-400", style: { animationDelay: `${i * 150}ms` } }, i))) }),
                ] })),
            ] }) }),
            _jsx("div", { className: "border-t border-slate-200 p-4", children: _jsxs("div", { className: "flex gap-2", children: [
                _jsx("input", { value: input, onChange: (e) => setInput(e.target.value), onKeyDown: (e) => e.key === 'Enter' && handleSend(), placeholder: "Ask the AI agent about your factory...", className: "flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" }),
                _jsx("button", { onClick: () => handleSend(), disabled: !input.trim() || loading, className: "flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-105 disabled:opacity-50", children: _jsx(Send, { className: "h-4 w-4" }) }),
            ] }) }),
        ] }),
        _jsxs("div", { className: "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3", children: [
            _jsx(FeatureCard, { icon: _jsx(Camera, {}), title: "Camera Analysis", desc: "AI-powered detection of anomalies in camera feeds", color: "text-cyan-600 bg-cyan-50" }),
            _jsx(FeatureCard, { icon: _jsx(Cpu, {}), title: "Sensor Monitoring", desc: "Real-time analysis of sensor data and alerts", color: "text-violet-600 bg-violet-50" }),
            _jsx(FeatureCard, { icon: _jsx(Shield, {}), title: "Compliance Reports", desc: "Automated safety and compliance reporting", color: "text-emerald-600 bg-emerald-50" }),
        ] }),
    ] }));
}

function FeatureCard({ icon, title, desc, color }) {
    return (_jsxs("div", { className: "rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md", children: [_jsx("div", { className: `mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${color}`, children: icon }), _jsx("h3", { className: "font-semibold text-slate-900", children: title }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: desc })] }));
}
