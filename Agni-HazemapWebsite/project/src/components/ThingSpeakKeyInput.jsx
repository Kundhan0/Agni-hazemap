import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Hash, KeyRound, Eye, EyeOff } from 'lucide-react';

export function isMissingThingSpeakKeyError(message = '') {
    const hasCol = message.includes('thingspeak_api_key') || message.includes('thingspeak_channel_id');
    return hasCol && (message.includes('schema cache') || message.includes('does not exist'));
}

export default function ThingSpeakKeyInput({ value, onChange, channelId = '', onChannelIdChange, inputClass = '' }) {
    const [visible, setVisible] = useState(false);

    return _jsxs("div", {
        className: "mt-3 space-y-1.5",
        children: [
            _jsxs("div", {
                className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
                children: [
                    onChannelIdChange && _jsxs("div", {
                        children: [
                            _jsx("label", {
                                className: "mb-1 block text-xs font-medium text-slate-600",
                                children: "ThingSpeak Channel ID",
                            }),
                            _jsxs("div", {
                                className: "relative",
                                children: [
                                    _jsx(Hash, {
                                        className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
                                    }),
                                    _jsx("input", {
                                        type: "text",
                                        inputMode: "numeric",
                                        autoComplete: "off",
                                        value: channelId,
                                        onChange: (e) => onChannelIdChange(e.target.value),
                                        placeholder: "e.g. 2456789",
                                        "aria-label": "ThingSpeak Channel ID",
                                        className: `${inputClass} pl-9 font-mono`,
                                    }),
                                ],
                            }),
                        ],
                    }),
                    _jsxs("div", {
                        className: onChannelIdChange ? "sm:col-span-2" : "",
                        children: [
                            _jsx("label", {
                                className: "mb-1 block text-xs font-medium text-slate-600",
                                children: "ThingSpeak API Key",
                            }),
                            _jsxs("div", {
                                className: "relative",
                                children: [
                                    _jsx(KeyRound, {
                                        className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
                                    }),
                                    _jsx("input", {
                                        type: visible ? "text" : "password",
                                        autoComplete: "off",
                                        spellCheck: false,
                                        value,
                                        onChange: (e) => onChange(e.target.value),
                                        placeholder: "Enter Read API Key (or paste full feed URL)",
                                        "aria-label": "ThingSpeak API Key",
                                        className: `${inputClass} pl-10 pr-10 font-mono`,
                                    }),
                                    _jsx("button", {
                                        type: "button",
                                        onClick: () => setVisible((v) => !v),
                                        "aria-label": visible ? "Hide ThingSpeak API Key" : "Show ThingSpeak API Key",
                                        className: "absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-slate-600",
                                        children: visible ? _jsx(EyeOff, { className: "h-4 w-4" }) : _jsx(Eye, { className: "h-4 w-4" }),
                                    }),
                                ],
                            }),
                        ],
                    }),
                ],
            }),
            _jsx("p", {
                className: "text-[11px] text-slate-500",
                children: "ThingSpeak requires Channel ID + Read API Key (or paste CHANNEL_ID:API_KEY or the full feeds.json URL).",
            }),
        ],
    });
}
