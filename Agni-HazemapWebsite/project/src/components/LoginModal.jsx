import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Lock, Mail, User, AlertCircle, ArrowRight } from 'lucide-react';
import Modal from '@/components/Modal';
import { useAuth } from '@/context/AuthContext';

export default function LoginModal({ open, onClose, onRegisterClick }) {
    const { signIn } = useAuth();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const { error: signInError } = await signIn(identifier, password);
            if (signInError) {
                setError(signInError);
                return;
            }
            onClose();
            setIdentifier('');
            setPassword('');
        } catch (signInError) {
            setError(signInError instanceof Error ? signInError.message : String(signInError));
        } finally {
            setLoading(false);
        }
    };

    return _jsx(Modal, {
        open,
        onClose,
        title: "Welcome Back",
        subtitle: "Sign in to your Agni Hazemap account",
        children: _jsxs("form", {
            onSubmit: handleSubmit,
            className: "space-y-5",
            children: [
                error && _jsxs("div", {
                    className: "flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700",
                    children: [
                        _jsx(AlertCircle, { className: "mt-0.5 h-4 w-4 shrink-0" }),
                        _jsx("span", { children: error }),
                    ],
                }),
                _jsxs("div", {
                    children: [
                        _jsx("label", {
                            className: "mb-1.5 block text-sm font-medium text-slate-700",
                            children: "Official company email or username",
                        }),
                        _jsxs("div", {
                            className: "relative",
                            children: [
                                _jsx(Mail, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
                                _jsx("input", {
                                    type: "text",
                                    value: identifier,
                                    onChange: (event) => setIdentifier(event.target.value),
                                    required: true,
                                    autoComplete: "username",
                                    placeholder: "official@company.com or username",
                                    className: "w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                                }),
                            ],
                        }),
                        _jsx("p", {
                            className: "mt-1 text-xs text-slate-500",
                            children: "Data operators can sign in with their assigned email. Owner personal email is not a login ID.",
                        }),
                    ],
                }),
                _jsxs("div", {
                    children: [
                        _jsx("label", {
                            className: "mb-1.5 block text-sm font-medium text-slate-700",
                            children: "Password",
                        }),
                        _jsxs("div", {
                            className: "relative",
                            children: [
                                _jsx(Lock, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
                                _jsx("input", {
                                    type: "password",
                                    value: password,
                                    onChange: (event) => setPassword(event.target.value),
                                    required: true,
                                    autoComplete: "current-password",
                                    placeholder: "••••••••",
                                    className: "w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                                }),
                            ],
                        }),
                    ],
                }),
                _jsx("button", {
                    type: "submit",
                    disabled: loading,
                    className: "w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:shadow-xl disabled:opacity-60",
                    children: loading ? 'Signing in...' : 'Sign In',
                }),
                _jsxs("div", {
                    className: "border-t border-slate-200 pt-4 text-center",
                    children: [
                        _jsx("p", { className: "text-sm text-slate-600", children: "New to Agni Hazemap?" }),
                        _jsxs("button", {
                            type: "button",
                            onClick: onRegisterClick,
                            className: "mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 transition hover:text-orange-800",
                            children: [
                                _jsx(User, { className: "h-4 w-4" }),
                                "Register your company",
                                _jsx(ArrowRight, { className: "h-4 w-4" }),
                            ],
                        }),
                    ],
                }),
            ],
        }),
    });
}
