import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { X } from 'lucide-react';
const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
};
export default function Modal({ open, onClose, title, subtitle, children, size = 'md', footer }) {
    useEffect(() => {
        if (!open)
            return;
        const handler = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', handler);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', handler);
            document.body.style.overflow = '';
        };
    }, [open, onClose]);
    if (!open)
        return null;
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]", children: [_jsx("div", { className: "absolute inset-0 bg-slate-950/70 backdrop-blur-sm", onClick: onClose }), _jsxs("div", { className: `relative w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl animate-[scaleIn_0.25s_ease-out]`, children: [_jsxs("div", { className: "flex items-start justify-between border-b border-slate-200 px-6 py-5", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-bold text-slate-900", children: title }), subtitle && _jsx("p", { className: "mt-1 text-sm text-slate-500", children: subtitle })] }), _jsx("button", { onClick: onClose, className: "rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700", "aria-label": "Close", children: _jsx(X, { className: "h-5 w-5" }) })] }), _jsx("div", { className: "max-h-[calc(90vh-9rem)] overflow-y-auto px-6 py-5", children: children }), footer && _jsx("div", { className: "border-t border-slate-200 bg-slate-50 px-6 py-4", children: footer })] })] }));
}
