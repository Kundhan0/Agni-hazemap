import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';
import { Flame, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const allNavItems = [
    { key: 'home', label: 'Home' },
    { key: 'workspaces', label: 'Workspace' },
    { key: 'ai-agent', label: 'AI Agent' },
    { key: 'data-operator', label: 'Data Operator' },
];

export default function Header({ currentPage, onNavigate, onLoginClick }) {
    const { user, company, signOut } = useAuth();
    const [mobileOpen, setMobileOpen] = useState(false);
    const isDataOperator = user?.app_metadata?.role === 'data_operator';
    const navItems = isDataOperator
        ? allNavItems.filter((item) => item.key === 'home' || item.key === 'ai-agent' || item.key === 'data-operator')
        : [
            ...allNavItems,
            ...(company ? [{ key: 'company-details', label: 'Company Details' }] : []),
        ];

    const handleNav = (page) => {
        onNavigate(page);
        setMobileOpen(false);
    };

    const handleSignOut = async () => {
        const { error } = await signOut();
        if (error) {
            window.alert(`Sign out failed: ${error}`);
            return;
        }
        setMobileOpen(false);
    };

    const signOutButton = (mobile = false) => _jsxs("button", {
        onClick: handleSignOut,
        className: mobile
            ? "flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-stone-300 hover:bg-white/5"
            : "flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-sm font-medium text-stone-300 transition hover:border-white/30 hover:bg-white/5 hover:text-white",
        children: [_jsx(LogOut, { className: "h-4 w-4" }), "Sign Out"],
    });

    const loginButton = (mobile = false) => _jsx("button", {
        onClick: () => {
            onLoginClick();
            setMobileOpen(false);
        },
        className: mobile
            ? "block w-full rounded-full bg-orange-500 px-4 py-2.5 text-center text-sm font-semibold text-white"
            : "rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400",
        children: "Login",
    });

    return _jsxs("header", {
        className: "sticky top-0 z-40 border-b border-white/10 bg-[#171817]/95 text-white shadow-lg shadow-black/5 backdrop-blur-xl",
        children: [
            _jsxs("div", {
                className: "mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8",
                children: [
                    _jsxs("button", {
                        onClick: () => handleNav('home'),
                        className: "flex items-center gap-2.5 transition hover:opacity-80",
                        children: [
                            _jsx("div", {
                                className: "flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/20",
                                children: _jsx(Flame, { className: "h-5 w-5" }),
                            }),
                            _jsx("span", { className: "text-[15px] font-semibold tracking-tight text-white", children: "Agni Hazemap" }),
                        ],
                    }),
                    _jsx("nav", {
                        className: "hidden items-center gap-1 md:flex",
                        children: navItems.map((item) => _jsx("button", {
                            onClick: () => handleNav(item.key),
                            className: `rounded-lg px-4 py-2 text-sm font-medium transition ${
                                currentPage === item.key
                                    ? 'bg-white/10 text-orange-200'
                                    : 'text-stone-400 hover:bg-white/5 hover:text-white'
                            }`,
                            children: item.label,
                        }, item.key)),
                    }),
                    user
                        ? _jsxs("div", {
                            className: "hidden items-center gap-3 md:flex",
                            children: [
                                _jsxs("div", {
                                    className: "flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5",
                                    children: [
                                        _jsx(ShieldCheck, { className: "h-4 w-4 text-emerald-400" }),
                                        _jsx("span", { className: "text-sm font-medium text-stone-200", children: company?.company_name ?? user.email }),
                                    ],
                                }),
                                signOutButton(),
                            ],
                        })
                        : _jsx("div", { className: "hidden md:block", children: loginButton() }),
                    _jsx("button", {
                        onClick: () => setMobileOpen(!mobileOpen),
                        className: "rounded-lg p-2 text-stone-300 transition hover:bg-white/10 md:hidden",
                        'aria-label': mobileOpen ? 'Close navigation menu' : 'Open navigation menu',
                        'aria-expanded': mobileOpen,
                        children: mobileOpen ? _jsx(X, { className: "h-5 w-5" }) : _jsx(Menu, { className: "h-5 w-5" }),
                    }),
                ],
            }),
            mobileOpen && _jsx("div", {
                className: "border-t border-white/10 bg-[#171817] md:hidden",
                children: _jsxs("nav", {
                    className: "space-y-1 px-4 py-3",
                    children: [
                        navItems.map((item) => _jsx("button", {
                            onClick: () => handleNav(item.key),
                            className: `block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                                currentPage === item.key
                                    ? 'bg-white/10 text-orange-200'
                                    : 'text-stone-400 hover:bg-white/5 hover:text-white'
                            }`,
                            children: item.label,
                        }, item.key)),
                        _jsx("div", { className: "pt-2", children: user ? signOutButton(true) : loginButton(true) }),
                    ],
                }),
            }),
        ],
    });
}
