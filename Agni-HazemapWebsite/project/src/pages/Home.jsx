import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Bot, Users, MapPin, Camera, Cpu, AlertTriangle, FileText, Shield, Activity, ArrowRight, Building2, Siren, ChevronDown, ChevronRight, Check, } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
const tourSections = [
    { id: 'workspace-tour', label: 'Workspaces' },
    { id: 'floorplan-tour', label: 'Floor plans' },
    { id: 'monitoring-tour', label: 'Monitoring' },
    { id: 'assistant-tour', label: 'AI assistant' },
];
export default function Home({ onNavigate, onLoginClick, onAIAgentClick }) {
    const { user } = useAuth();
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        (async () => {
            if (user) {
                const { data: wsData } = await supabase
                    .from('workspaces')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });
                setWorkspaces(wsData ?? []);
            }
            setLoading(false);
        })();
    }, [user]);
    useEffect(() => {
        const revealElements = document.querySelectorAll('.story-reveal');
        if (!('IntersectionObserver' in window)) {
            revealElements.forEach((element) => element.classList.add('is-visible'));
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.16 });
        revealElements.forEach((element) => observer.observe(element));
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        const nav = document.querySelector('[aria-label="Product tour sections"] > div');
        if (!nav)
            return;
        const updateIndicator = () => {
            const activeLink = nav.querySelector('a[aria-current="location"]');
            if (!activeLink)
                return;
            const navRect = nav.getBoundingClientRect();
            const linkRect = activeLink.getBoundingClientRect();
            nav.style.setProperty('--tour-indicator-x', `${linkRect.left - navRect.left + nav.scrollLeft}px`);
            nav.style.setProperty('--tour-indicator-y', `${linkRect.top - navRect.top + nav.scrollTop}px`);
            nav.style.setProperty('--tour-indicator-width', `${linkRect.width}px`);
            nav.style.setProperty('--tour-indicator-height', `${linkRect.height}px`);
        };
        updateIndicator();
        const mutationObserver = new MutationObserver(updateIndicator);
        mutationObserver.observe(nav, {
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-current'],
        });
        const resizeObserver = new ResizeObserver(updateIndicator);
        resizeObserver.observe(nav);
        nav.querySelectorAll('a').forEach((link) => resizeObserver.observe(link));
        nav.addEventListener('scroll', updateIndicator, { passive: true });
        window.addEventListener('resize', updateIndicator);
        return () => {
            mutationObserver.disconnect();
            resizeObserver.disconnect();
            nav.removeEventListener('scroll', updateIndicator);
            window.removeEventListener('resize', updateIndicator);
        };
    }, []);
    const handleWorkspaceClick = () => {
        if (!user) {
            onLoginClick();
        }
        else {
            onNavigate('workspaces');
        }
    };
    const handleAIAgent = () => {
        if (!user) {
            onLoginClick();
        }
        else {
            onAIAgentClick();
        }
    };
    return (_jsxs("div", { className: "bg-[#f7f5f0] text-slate-900", children: [_jsx(ScrollVideoStory, { onWorkspaceClick: handleWorkspaceClick, onAIAgentClick: handleAIAgent }), _jsx(CapabilityTour, { onWorkspaceClick: handleWorkspaceClick, onOperatorClick: () => {
                    if (!user)
                        onLoginClick();
                    else
                        onNavigate('data-operator');
                }, onAIAgentClick: handleAIAgent }), !user && !loading && (_jsx("div", { className: "border-b border-orange-200 bg-[#fff0df]", children: _jsxs("div", { className: "mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-6 lg:px-8", children: [_jsx("p", { className: "text-sm font-medium text-orange-950", children: "New to Agni Hazemap? Login or register to create workspaces and start monitoring your factory." }), _jsx("button", { onClick: onLoginClick, className: "rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700", children: "Login / Register" })] }) })), user && (_jsxs("section", { className: "mx-auto max-w-7xl px-5 py-20 sm:px-8", children: [_jsxs("div", { className: "mb-8 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow text-orange-700", children: "Your operations" }), _jsx("h2", { className: "mt-2 text-3xl font-semibold tracking-tight text-slate-900", children: "Your Workspaces" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Monitor your factory operations in real-time" })] }), _jsxs("button", { onClick: () => onNavigate('workspaces'), className: "flex items-center gap-1.5 text-sm font-semibold text-orange-700 transition hover:text-orange-800", children: ["Manage ", _jsx(ArrowRight, { className: "h-4 w-4" })] })] }), workspaces.length === 0 ? (_jsxs("div", { className: "rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center", children: [_jsx(Building2, { className: "mx-auto h-12 w-12 text-slate-300" }), _jsx("h3", { className: "mt-4 text-lg font-semibold text-slate-700", children: "No workspaces yet" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Create your first workspace to start monitoring" }), _jsx("button", { onClick: () => onNavigate('workspaces'), className: "mt-5 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-orange-700", children: "Add New Workspace" })] })) : (_jsx("div", { className: "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3", children: workspaces.map((ws) => (_jsx(WorkspaceCard, { workspace: ws }, ws.id))) }))] }))] }));
}
function ScrollVideoStory({ onWorkspaceClick, onAIAgentClick, }) {
    const storyRef = useRef(null);
    const videoRef = useRef(null);
    const [activeShot, setActiveShot] = useState(0);
    useEffect(() => {
        const nav = storyRef.current?.querySelector('[aria-label="Video story shots"]');
        if (!nav)
            return;
        const updateIndicator = () => {
            const activeButton = nav.querySelector('button[aria-pressed="true"]');
            if (!activeButton)
                return;
            const navRect = nav.getBoundingClientRect();
            const buttonRect = activeButton.getBoundingClientRect();
            nav.style.setProperty('--shot-indicator-x', `${buttonRect.left - navRect.left + nav.scrollLeft}px`);
            nav.style.setProperty('--shot-indicator-y', `${buttonRect.top - navRect.top + nav.scrollTop}px`);
            nav.style.setProperty('--shot-indicator-width', `${buttonRect.width}px`);
            nav.style.setProperty('--shot-indicator-height', `${buttonRect.height}px`);
        };
        updateIndicator();
        const mutationObserver = new MutationObserver(updateIndicator);
        mutationObserver.observe(nav, {
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-pressed'],
        });
        const resizeObserver = new ResizeObserver(updateIndicator);
        resizeObserver.observe(nav);
        nav.querySelectorAll('button').forEach((button) => resizeObserver.observe(button));
        nav.addEventListener('scroll', updateIndicator, { passive: true });
        window.addEventListener('resize', updateIndicator);
        return () => {
            mutationObserver.disconnect();
            resizeObserver.disconnect();
            nav.removeEventListener('scroll', updateIndicator);
            window.removeEventListener('resize', updateIndicator);
        };
    }, []);
    useEffect(() => {
        const story = storyRef.current;
        const video = videoRef.current;
        if (!story || !video)
            return;
        let frame = 0;
        const slides = Array.from(story.querySelectorAll('.scroll-video-slide'));
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const syncVideoToScroll = () => {
            if (frame)
                return;
            frame = window.requestAnimationFrame(() => {
                frame = 0;
                const scrollRange = Math.max(1, story.offsetHeight - window.innerHeight);
                const progress = reduceMotion.matches
                    ? 0
                    : Math.min(1, Math.max(0, -story.getBoundingClientRect().top / scrollRange));
                if (reduceMotion.matches) {
                    setActiveShot(0);
                }
                else {
                    const viewportCenter = window.innerHeight / 2;
                    const nearestSlide = slides.reduce((nearest, slide, index) => {
                        const distance = Math.abs(slide.getBoundingClientRect().top + slide.offsetHeight / 2 - viewportCenter);
                        return distance < nearest.distance ? { index, distance } : nearest;
                    }, { index: 0, distance: Number.POSITIVE_INFINITY });
                    setActiveShot(Math.max(0, nearestSlide.index));
                }
                if (!Number.isFinite(video.duration) || video.duration <= 0)
                    return;
                const targetTime = progress * video.duration;
                if (Math.abs(video.currentTime - targetTime) > 0.04) {
                    video.currentTime = targetTime;
                }
            });
        };
        video.pause();
        window.addEventListener('scroll', syncVideoToScroll, { passive: true });
        window.addEventListener('resize', syncVideoToScroll);
        video.addEventListener('loadedmetadata', syncVideoToScroll);
        reduceMotion.addEventListener('change', syncVideoToScroll);
        syncVideoToScroll();
        return () => {
            window.removeEventListener('scroll', syncVideoToScroll);
            window.removeEventListener('resize', syncVideoToScroll);
            video.removeEventListener('loadedmetadata', syncVideoToScroll);
            reduceMotion.removeEventListener('change', syncVideoToScroll);
            if (frame)
                window.cancelAnimationFrame(frame);
        };
    }, []);
    return (_jsxs(_Fragment, { children: [_jsxs("section", { ref: storyRef, id: "incident-story", className: "scroll-video-story relative bg-[#171817] text-white", children: [_jsxs("div", { className: "scroll-video-stage sticky top-0 z-0 h-screen overflow-hidden", children: [_jsx("video", { ref: videoRef, className: "absolute inset-0 h-full w-full object-cover", src: "/videos/realisticVideo.mp4", muted: true, playsInline: true, preload: "auto", "aria-hidden": "true" }), _jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#10110f]/85 via-[#10110f]/45 to-[#10110f]/25" }), _jsx("div", { className: "absolute inset-0 bg-gradient-to-t from-[#10110f]/65 via-transparent to-[#10110f]/35" }), _jsxs("div", { className: "absolute left-5 right-5 top-6 z-10 mx-auto flex max-w-7xl items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75 sm:left-8 sm:right-8", children: [_jsxs("span", { className: "flex items-center gap-2", children: [_jsx("span", { className: "live-dot" }), " A factory emergency, step by step"] }), _jsxs("span", { className: "hidden sm:inline", children: [activeShot ? `Shot ${activeShot} of ${incidentShots.length}` : 'Opening scene', " \u00B7 Scroll to move the footage"] })] })] }), _jsxs("div", { className: "scroll-video-track relative z-10 -mt-[calc(100svh+4.625rem)] sm:-mt-[calc(100svh+6.125rem)]", children: [_jsx("nav", { "aria-label": "Video story shots", className: "sticky top-[calc(100svh-4.625rem)] z-50 mx-auto mb-5 flex w-[calc(100%-2.5rem)] max-w-7xl items-center justify-between gap-1.5 rounded-2xl border border-white/15 bg-[#171817]/90 p-2 shadow-xl backdrop-blur-md sm:top-[calc(100svh-6.125rem)] sm:mb-8 sm:w-[calc(100%-4rem)] sm:gap-2 sm:p-3", children: incidentShots.map((shot, index) => (_jsxs("button", { type: "button", "aria-label": `Go to shot ${index + 1}: ${shot.title}`, "aria-pressed": activeShot === index + 1, onClick: () => document.getElementById(`incident-shot-${index + 1}`)?.scrollIntoView({
                                        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                                    }), className: `flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition sm:h-10 sm:gap-2 ${activeShot === index + 1
                                        ? 'bg-orange-500 text-white'
                                        : 'text-white/80 hover:bg-white/10 hover:text-white'}`, children: [_jsx("span", { children: String(index + 1).padStart(2, '0') }), _jsx("span", { className: "hidden truncate lg:inline", children: shot.navLabel })] }, shot.title))) }), _jsx("article", { className: "scroll-video-slide flex min-h-[100svh] items-center px-5 pb-12 pt-20 sm:px-8", children: _jsx("div", { className: "mx-auto w-full max-w-7xl", children: _jsxs("div", { className: "max-w-2xl rounded-[2rem] border border-white/10 bg-[#171817]/35 p-6 shadow-2xl backdrop-blur-sm sm:p-10", children: [_jsx("p", { className: "eyebrow text-orange-300", children: "Industrial safety, in real time" }), _jsxs("h1", { className: "mt-5 text-5xl font-semibold leading-[0.98] tracking-[-0.06em] sm:text-7xl", children: ["When every", _jsx("span", { className: "mt-1 block font-serif italic font-normal text-orange-300", children: "second matters." })] }), _jsx("p", { className: "mt-6 max-w-xl text-base leading-7 text-stone-200 sm:text-lg", children: "Follow an incident from the first warning to emergency response. Scroll down to advance the film, or scroll back up to rewind." }), _jsx("p", { className: "mt-3 text-xs leading-5 text-white/65", children: "The video and drone response are illustrative\u2014not live feeds or capabilities this site controls." }), _jsxs("div", { className: "mt-8 flex flex-wrap gap-3", children: [_jsxs("button", { onClick: onWorkspaceClick, className: "group inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-400", children: ["Explore your workspace ", _jsx(ArrowRight, { className: "h-4 w-4 transition group-hover:translate-x-1" })] }), _jsxs("a", { href: "#incident-shot-1", className: "inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-sm font-medium text-white transition hover:bg-white/10", children: ["See the response ", _jsx(ChevronDown, { className: "h-4 w-4" })] })] }), _jsx("p", { className: "mt-7 text-[10px] uppercase tracking-[0.16em] text-white/60", children: "Scroll to control video \u00B7 Up rewinds \u00B7 Down advances" })] }) }) }), incidentShots.map((shot, index) => (_jsx(IncidentShot, { shot: shot, index: index, onAIAgentClick: onAIAgentClick }, shot.title)))] })] }), _jsx("section", { id: "response-tools", className: "border-y border-stone-200 bg-[#eeebe4] px-5 py-20 sm:px-8 lg:py-24", children: _jsxs("div", { className: "mx-auto max-w-7xl", children: [_jsxs("div", { className: "story-reveal grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-end", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow text-orange-700", children: "Designed for the real world" }), _jsx("h2", { className: "mt-3 text-3xl font-semibold tracking-tight sm:text-4xl", children: "Preparedness you can see." })] }), _jsx("p", { className: "max-w-xl leading-7 text-stone-600 md:justify-self-end", children: "Bring your floor plans, teams, cameras, and sensors into one connected workspace. Make everyday monitoring easier\u2014and give incident response more context." })] }), _jsxs("div", { className: "mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: [_jsx(ToolCard, { icon: _jsx(Camera, {}), number: "01", title: "Camera awareness", description: "Keep an eye on coverage and unusual activity across factory zones." }), _jsx(ToolCard, { icon: _jsx(Activity, {}), number: "02", title: "Sensor signals", description: "Make changing environmental readings easier to spot and follow up." }), _jsx(ToolCard, { icon: _jsx(Shield, {}), number: "03", title: "Hazard mapping", description: "Understand where risk is reported in the context of your floor plan." }), _jsx(ToolCard, { icon: _jsx(Bot, {}), number: "04", title: "AI assistance", description: "Ask questions about monitoring data and get a useful starting point." })] }), _jsxs("div", { className: "mt-7 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#20211f] p-5 text-white sm:flex-row sm:items-center sm:px-7", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold", children: "Have a question about your factory?" }), _jsx("p", { className: "mt-1 text-sm text-stone-400", children: "Start with the AI assistant for a quick look at monitoring data." })] }), _jsxs("button", { onClick: onAIAgentClick, className: "group inline-flex shrink-0 items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400", children: ["Open AI assistant ", _jsx(ArrowRight, { className: "h-4 w-4 transition group-hover:translate-x-1" })] })] })] }) })] }));
}
function CapabilityTour({ onWorkspaceClick, onOperatorClick, onAIAgentClick, }) {
    const [activeSection, setActiveSection] = useState('workspace-tour');
    useEffect(() => {
        const targets = tourSections
            .map(({ id }) => document.getElementById(id))
            .filter((element) => element !== null);
        if (targets.length === 0)
            return;
        let frame = 0;
        const updateActiveSection = () => {
            if (frame)
                return;
            frame = window.requestAnimationFrame(() => {
                frame = 0;
                const activationLine = window.innerHeight * 0.35;
                const currentSection = targets.reduce((current, target) => target.getBoundingClientRect().top <= activationLine ? target : current, targets[0]);
                setActiveSection((current) => current === currentSection.id ? current : currentSection.id);
            });
        };
        window.addEventListener('scroll', updateActiveSection, { passive: true });
        window.addEventListener('resize', updateActiveSection);
        updateActiveSection();
        return () => {
            window.removeEventListener('scroll', updateActiveSection);
            window.removeEventListener('resize', updateActiveSection);
            if (frame)
                window.cancelAnimationFrame(frame);
        };
    }, []);
    return (_jsxs("section", { "aria-labelledby": "capability-tour-title", className: "bg-[#f7f5f0]", children: [_jsx("div", { className: "border-b border-stone-200 bg-white", children: _jsxs("div", { className: "mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16", children: [_jsx("p", { className: "eyebrow text-orange-700", children: "A guided tour" }), _jsx("h2", { id: "capability-tour-title", className: "mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl", children: "See what you can do, one step at a time." }), _jsx("p", { className: "mt-4 max-w-2xl text-base leading-7 text-slate-600", children: "Agni Hazemap brings factory details, floor-plan context, and monitoring tools into one place. Use this guide to see what each area is for and where to start." })] }) }), _jsx("nav", { "aria-label": "Product tour sections", className: "sticky top-[4.5rem] z-30 border-b border-stone-200 bg-[#f7f5f0]/95 backdrop-blur", children: _jsx("div", { className: "mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 sm:px-8", children: tourSections.map((section, index) => (_jsxs("a", { href: `#${section.id}`, "aria-current": activeSection === section.id ? 'location' : undefined, className: `inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${activeSection === section.id
                            ? 'bg-[#20211f] text-white'
                            : 'text-stone-600 hover:bg-white hover:text-slate-900'}`, children: [_jsxs("span", { className: "text-[10px] font-bold opacity-60", children: ["0", index + 1] }), section.label, activeSection === section.id && _jsx(ChevronDown, { className: "h-3.5 w-3.5" })] }, section.id))) }) }), _jsxs("div", { className: "mx-auto max-w-7xl px-5 sm:px-8", children: [_jsx(TourSection, { id: "workspace-tour", number: "01", label: "Start with your factory", title: "Create a workspace for each site.", description: "A workspace is the home for one factory's key information. Add its name, location, floor area, operating zone, employee count, and supporting files so your team can find the details together.", details: [
                            'Keep factory details and uploaded documents together.',
                            'Add camera and sensor names, types, and locations.',
                            'Review workspace summaries and reported zone counts.',
                        ], icon: _jsx(Building2, { className: "h-6 w-6" }), actionLabel: "Explore workspaces", onAction: onWorkspaceClick }), _jsx(TourSection, { id: "floorplan-tour", number: "02", label: "Add floor-plan context", title: "See zones and equipment in context.", description: "Upload a factory blueprint to a workspace and, when the zone-detection service is configured, process it to identify rooms and hazard-zone counts. The workspace can then show the uploaded plan alongside the generated map and detected-room details.", details: [
                            'Use room names to describe where cameras or alerts belong.',
                            'Compare red, orange, yellow, and green zone counts.',
                            'Map processing depends on the configured zone-detection service.',
                        ], icon: _jsx(MapPin, { className: "h-6 w-6" }), actionLabel: "Set up a workspace", onAction: onWorkspaceClick }), _jsx(TourSection, { id: "monitoring-tour", number: "03", label: "Review operations", title: "Bring the day\u2019s operating picture together.", description: "The Data Operator dashboard lets you choose a workspace, review its configured sensors and summary counts, record how many employees are working today, and compare an entered outside temperature with the dashboard's inside reading.", details: [
                            'Review configured sensors, camera counts, cases, and zone totals.',
                            'Save the number of employees working today to the workspace.',
                            'Select a current situation and inspect the temperature comparison.',
                        ], icon: _jsx(Activity, { className: "h-6 w-6" }), actionLabel: "Open Data Operator", onAction: onOperatorClick }), _jsx(TourSection, { id: "assistant-tour", number: "04", label: "Ask the assistant", title: "Explore safety questions in plain language.", description: "The assistant page offers quick prompts for factory safety status, camera anomalies, sensor alerts, and compliance reports. It is a useful way to explore the workflow and the kinds of questions the product is designed to support.", details: [
                            'Try a suggested prompt or type your own question.',
                            'Explore camera, sensor, safety, and compliance topics.',
                            'Current replies are demo guidance, not live AI analysis or emergency advice.',
                        ], icon: _jsx(Bot, { className: "h-6 w-6" }), actionLabel: "Try the AI assistant", onAction: onAIAgentClick, last: true })] })] }));
}
function TourSection({ id, number, label, title, description, details, icon, actionLabel, onAction, last = false, }) {
    return (_jsx("article", { id: id, className: `scroll-mt-28 border-b border-stone-200 py-14 sm:py-20 ${last ? 'border-b-0' : ''}`, children: _jsxs("div", { className: "grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-16", children: [_jsxs("div", { className: "story-reveal", children: [_jsxs("div", { className: "flex items-center gap-3 text-orange-700", children: [_jsx("span", { className: "flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100", children: icon }), _jsxs("span", { className: "eyebrow", children: [number, " / ", label] })] }), _jsx("h3", { className: "mt-5 max-w-lg text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl", children: title }), _jsx("p", { className: "mt-4 max-w-xl leading-7 text-stone-600", children: description }), _jsxs("button", { type: "button", onClick: onAction, className: "group mt-6 inline-flex items-center gap-2 rounded-full bg-[#20211f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600", children: [actionLabel, _jsx(ArrowRight, { className: "h-4 w-4 transition group-hover:translate-x-1" })] })] }), _jsxs("div", { className: "story-reveal rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8", children: [_jsx("p", { className: "eyebrow text-stone-400", children: "What you can do" }), _jsx("ul", { className: "mt-5 space-y-4", children: details.map((detail) => (_jsxs("li", { className: "flex gap-3 text-sm leading-6 text-slate-700", children: [_jsx(Check, { className: "mt-1 h-4 w-4 shrink-0 text-emerald-600" }), _jsx("span", { children: detail })] }, detail))) }), _jsxs("a", { href: "#response-tools", className: "mt-7 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:text-orange-800", children: ["See the full tool overview ", _jsx(ChevronRight, { className: "h-4 w-4" })] })] })] }) }));
}
const incidentShots = [
    {
        navLabel: 'Operations',
        title: 'NORMAL FACTORY OPERATIONS',
        description: 'The shift begins under routine conditions. Employees work across the site while cameras and sensors provide the monitoring context operators use to understand normal activity.',
        detail: 'Establish a baseline before anything changes.',
    },
    {
        navLabel: 'Incidents',
        title: 'MULTIPLE FIRE INCIDENTS',
        description: 'The scenario escalates as fire appears in more than one area. Showing multiple incidents makes clear why teams need a shared view of affected locations and changing priorities.',
        detail: 'More than one affected area calls for coordinated awareness.',
    },
    {
        navLabel: 'Detection',
        title: 'AI DETECTION AND EMERGENCY ALERT',
        description: 'The scenario depicts AI identifying signs of fire and raising an emergency alert. In the product, monitoring information and hazard zones help operators review what is happening.',
        detail: 'An alert is a prompt for people to assess and respond.',
    },
    {
        navLabel: 'Deployment',
        title: 'AUTONOMOUS DRONE FLEET DEPLOYMENT',
        description: 'A fleet of autonomous drones is shown deploying as a conceptual emergency-response capability. This scene illustrates the story; it does not mean Agni Hazemap controls or dispatches drones.',
        detail: 'Drone deployment is illustrative, not a feature claim.',
    },
    {
        navLabel: 'Rescue',
        title: 'RESCUE DRONES SEARCH FOR WORKERS',
        description: 'The rescue drones search the depicted areas for workers who may need help. The floor-plan and zone context in a workspace helps people understand locations; it is not a substitute for trained responders.',
        detail: 'People and responder safety remain the priority.',
    },
    {
        navLabel: 'Fire response',
        title: 'MULTIPLE FIRE EXTINGUISHING DRONES',
        description: 'The video imagines several drones working to contain fires in different areas. This is a visual scenario only: the website does not operate fire-fighting equipment or verify that an area is safe.',
        detail: 'Equipment actions shown in the video are conceptual.',
    },
    {
        navLabel: 'Coordination',
        title: 'CENTRAL AI COORDINATION',
        description: 'A central AI view brings incident information together so teams can follow the developing situation. The assistant on this website provides demo responses, not live autonomous incident coordination.',
        detail: 'Use the workspace to review context; people make decisions.',
    },
    {
        navLabel: 'Outcome',
        title: 'SUCCESSFUL EMERGENCY RESPONSE',
        description: 'The illustrated scenario concludes with the response bringing the emergency under control. Real incidents have different outcomes; follow your site procedures and contact emergency services when needed.',
        detail: 'The ending is a story, not a prediction or guarantee.',
    },
];
function IncidentShot({ shot, index, onAIAgentClick, }) {
    const nextId = index < incidentShots.length - 1
        ? `incident-shot-${index + 2}`
        : 'response-tools';
    return (_jsx("article", { id: `incident-shot-${index + 1}`, className: "scroll-video-slide flex min-h-[100svh] scroll-mt-0 items-center px-5 pb-24 pt-20 sm:px-8", children: _jsx("div", { className: "mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-2 lg:items-center", children: _jsxs("div", { className: `max-w-xl rounded-[2rem] border p-6 backdrop-blur-md sm:p-9 ${index === incidentShots.length - 1
                    ? 'border-emerald-200/20 bg-[#10201a]/75'
                    : 'border-white/10 bg-[#171817]/65'}`, children: [_jsxs("p", { className: "eyebrow text-orange-300", children: ["SHOT ", index + 1, " / 8 \u00B7 INCIDENT WALKTHROUGH"] }), _jsx("h2", { className: "mt-4 text-3xl font-semibold tracking-tight sm:text-5xl", children: shot.title }), _jsx("p", { className: "mt-5 leading-7 text-stone-200", children: shot.description }), _jsxs("div", { className: "mt-7 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4", children: [_jsx("span", { className: "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-400/15 text-orange-200", children: index === 0 ? _jsx(Activity, { className: "h-4 w-4" }) : _jsx(Siren, { className: "h-4 w-4" }) }), _jsx("p", { className: "text-sm leading-6 text-stone-200", children: shot.detail })] }), index === incidentShots.length - 1 && (_jsxs("button", { onClick: onAIAgentClick, className: "group mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-400", children: ["Open AI assistant ", _jsx(ArrowRight, { className: "h-4 w-4 transition group-hover:translate-x-1" })] })), _jsxs("a", { href: `#${nextId}`, className: "mt-7 inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10", children: [index === incidentShots.length - 1 ? 'Explore the safety tools' : `Continue to shot ${index + 2}`, _jsx(ChevronDown, { className: "h-4 w-4" })] })] }) }) }));
}
function ToolCard({ icon, number, title, description }) {
    return _jsxs("article", { className: "tool-card rounded-2xl border border-stone-200 bg-[#f8f6f1] p-5 transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-stone-900/5", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700", children: icon }), _jsx("span", { className: "text-[10px] font-bold tracking-widest text-stone-400", children: number })] }), _jsx("h3", { className: "mt-6 font-semibold", children: title }), _jsx("p", { className: "mt-2 text-sm leading-6 text-stone-500", children: description })] });
}
function WorkspaceCard({ workspace: ws }) {
    return (_jsxs("div", { className: "overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-xl", children: [_jsxs("div", { className: "relative h-44 overflow-hidden", children: [ws.image_url || ws.blueprint_image_url ? (_jsx("img", { src: ws.image_url ?? ws.blueprint_image_url ?? '', alt: ws.factory_name, className: "h-full w-full object-cover transition hover:scale-105" })) : (_jsx("div", { className: "flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200", children: _jsx(Building2, { className: "h-12 w-12 text-slate-300" }) })), _jsxs("div", { className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4", children: [_jsx("h3", { className: "font-bold text-white", children: ws.factory_name }), _jsxs("p", { className: "flex items-center gap-1 text-xs text-slate-200", children: [_jsx(MapPin, { className: "h-3 w-3" }), " ", ws.factory_address ?? 'Location not set'] })] })] }), _jsxs("div", { className: "p-5", children: [_jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsx(Metric, { icon: _jsx(Users, { className: "h-4 w-4" }), label: "Employees", value: `${ws.employees_working_today ?? 0}/${ws.num_employees}`, color: "text-blue-600 bg-blue-50" }), _jsx(Metric, { icon: _jsx(Camera, { className: "h-4 w-4" }), label: "Cameras", value: ws.cameras_working, color: "text-cyan-600 bg-cyan-50" }), _jsx(Metric, { icon: _jsx(Cpu, { className: "h-4 w-4" }), label: "Sensors", value: ws.sensors_working, color: "text-violet-600 bg-violet-50" }), _jsx(Metric, { icon: _jsx(AlertTriangle, { className: "h-4 w-4" }), label: "Cases", value: ws.num_cases, color: "text-red-600 bg-red-50" })] }), _jsxs("div", { className: "mt-4 flex gap-2", children: [_jsx(ZoneBadge, { label: "Red", count: ws.red_zones, color: "bg-red-100 text-red-700" }), _jsx(ZoneBadge, { label: "Orange", count: ws.orange_zones, color: "bg-orange-100 text-orange-700" }), _jsx(ZoneBadge, { label: "Yellow", count: ws.yellow_zones, color: "bg-amber-100 text-amber-700" }), _jsx(ZoneBadge, { label: "Green", count: ws.green_zones, color: "bg-emerald-100 text-emerald-700" })] }), ws.summary_report && (_jsxs("div", { className: "mt-4 rounded-lg bg-slate-50 p-3", children: [_jsxs("div", { className: "flex items-center gap-1.5 text-xs font-semibold text-slate-500", children: [_jsx(FileText, { className: "h-3.5 w-3.5" }), " Summary Report"] }), _jsx("p", { className: "mt-1 text-xs leading-relaxed text-slate-600", children: ws.summary_report })] }))] })] }));
}
function Metric({ icon, label, value, color }) {
    return (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: `flex h-8 w-8 items-center justify-center rounded-lg ${color}`, children: icon }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-bold text-slate-900", children: value }), _jsx("p", { className: "text-xs text-slate-500", children: label })] })] }));
}
function ZoneBadge({ label, count, color }) {
    return (_jsxs("div", { className: `flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${color}`, children: [_jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-current" }), label, ": ", count] }));
}
