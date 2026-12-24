import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Flame, Mail, Phone, Linkedin, Globe, ArrowUpRight } from 'lucide-react';
const teamMembers = [
    {
        name: 'KUNDHAN',
        role: 'AIML & ROBOTICS',
        email: 'kundhanakkenapally@gmail.com',
        phone: '+91 6300086052',
    },
    {
        name: 'HARI CHANDANA',
        role: 'AIML',
        email: 'gedelaharichandana39@gmail.com',
        phone: '+91 95052 86764',
    },
    {
        name: 'SETHU SAMPATH',
        role: 'Frontend Web Development & Testing',
        email: 'sethusampath01112006@gmail.com',
        phone: '+91 93927 59523',
    },
    {
        name: 'POOJITHA CHOWDHARY',
        role: 'Backend Web Development & Testing',
        email: 'poojithanagothi@gmail.com',
        phone: '+91 83098 73732',
    },
    {
        name: 'PREM',
        role: 'Research, Analysis & Data Engineer',
        email: 'premmacharla2007@gmail.com',
        phone: '+91 82476 99591',
    },
    {
        name: 'AMITH REDDY',
        role: 'Presentation, Documenation & CAD Designer',
        email: 'amithreddyyanala2006@gmail.com',
        phone: '+91 95154 24862',
    },
];
export default function Footer() {
    return (_jsx("footer", { className: "border-t border-white/10 bg-[#171817] text-stone-300", children: _jsxs("div", { className: "mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-16", children: [_jsxs("div", { className: "grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr]", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500", children: _jsx(Flame, { className: "h-5 w-5 text-white" }) }), _jsx("span", { className: "text-lg font-semibold text-white", children: "Agni Hazemap" })] }), _jsx("p", { className: "mt-5 max-w-md text-sm leading-7 text-stone-400", children: "A clearer picture of factory safety. Connect monitoring, hazard maps, and response tools to help teams look out for one another." }), _jsxs("div", { className: "mt-5 flex gap-3", children: [_jsx("a", { href: "#", "aria-label": "Website", className: "rounded-full border border-white/10 p-2.5 text-stone-400 transition hover:border-orange-400/40 hover:bg-orange-400/10 hover:text-orange-200", children: _jsx(Globe, { className: "h-4 w-4" }) }), _jsx("a", { href: "#", "aria-label": "LinkedIn", className: "rounded-full border border-white/10 p-2.5 text-stone-400 transition hover:border-orange-400/40 hover:bg-orange-400/10 hover:text-orange-200", children: _jsx(Linkedin, { className: "h-4 w-4" }) }), _jsx("a", { href: "mailto:contact@agni-hazemap.com", "aria-label": "Email us", className: "rounded-full border border-white/10 p-2.5 text-stone-400 transition hover:border-orange-400/40 hover:bg-orange-400/10 hover:text-orange-200", children: _jsx(Mail, { className: "h-4 w-4" }) })] })] }), _jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-300", children: "People behind Agni" }), _jsx("h3", { className: "mt-2 text-xl font-semibold text-white", children: "Meet the team" })] }), _jsx(ArrowUpRight, { className: "h-5 w-5 text-stone-500" })] }), _jsx("div", { className: "mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3", children: teamMembers.map((member) => (_jsxs("div", { className: "rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 transition hover:border-white/15 hover:bg-white/[0.06]", children: [_jsx("p", { className: "font-semibold text-white", children: member.name }), _jsx("p", { className: "mt-1 text-xs text-orange-300", children: member.role }), _jsxs("div", { className: "mt-3 space-y-1.5 text-xs text-stone-400", children: [_jsxs("a", { href: `mailto:${member.email}`, className: "flex items-center gap-2 transition hover:text-stone-200", children: [_jsx(Mail, { className: "h-3.5 w-3.5 shrink-0" }), _jsx("span", { className: "truncate", children: member.email })] }), _jsxs("a", { href: `tel:${member.phone}`, className: "flex items-center gap-2 transition hover:text-stone-200", children: [_jsx(Phone, { className: "h-3.5 w-3.5 shrink-0" }), _jsx("span", { children: member.phone })] })] })] }, member.name))) })] })] }), _jsxs("div", { className: "mt-10 border-t border-white/10 pt-6 text-center text-xs text-stone-500", children: ["\u00A9 ", new Date().getFullYear(), " Agni Hazemap. All rights reserved."] })] }) }));
}
