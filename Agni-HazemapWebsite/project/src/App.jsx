import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useAgniStream } from '@/hooks/useAgniStream';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AlertsDrawer from '@/components/AlertsDrawer';
import LoginModal from '@/components/LoginModal';
import RegisterModal from '@/components/RegisterModal';
import Home from '@/pages/Home';
import Workspaces from '@/pages/Workspaces';
import AIAgent from '@/pages/AIAgent';
import DataOperator from '@/pages/DataOperator';
import CompanyDetails from '@/pages/CompanyDetails';
function AppContent() {
    const { user, company, session } = useAuth();
    const [page, setPage] = useState('home');
    const [loginOpen, setLoginOpen] = useState(false);
    const [registerOpen, setRegisterOpen] = useState(false);
    const [alertsOpen, setAlertsOpen] = useState(false);
    const stream = useAgniStream({ accessToken: session?.access_token ?? null, enabled: true });
    const isDataOperator = user?.app_metadata?.role === 'data_operator';
    const isCompanyOwner = Boolean(user && company && !isDataOperator);
    useEffect(() => {
        if (isDataOperator)
            setPage('data-operator');
    }, [isDataOperator]);
    useEffect(() => {
        if (!user)
            setPage('home');
    }, [user]);
    const handleNavigate = (target) => {
        if (isDataOperator && target !== 'home' && target !== 'data-operator' && target !== 'ai-agent') {
            setPage('data-operator');
            return;
        }
        if (target === 'company-details' && !isCompanyOwner) {
            setPage(isDataOperator ? 'data-operator' : 'home');
            return;
        }
        if ((target === 'workspaces' || target === 'data-operator' || target === 'company-details') && !user) {
            setLoginOpen(true);
            return;
        }
        setPage(target);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const openRegister = () => {
        setLoginOpen(false);
        setRegisterOpen(true);
    };
    const backToLogin = () => {
        setRegisterOpen(false);
        setLoginOpen(true);
    };
    const renderHome = () => _jsx(Home, {
        onNavigate: handleNavigate,
        onLoginClick: () => setLoginOpen(true),
        onAIAgentClick: () => handleNavigate('ai-agent'),
    });
    const blockedPage = (page === 'workspaces' && (!user || isDataOperator))
        || (page === 'data-operator' && !user);
    return _jsxs("div", {
        className: "flex min-h-screen flex-col bg-[#f7f5f0]",
        children: [
            _jsx(Header, {
                currentPage: page,
                onNavigate: handleNavigate,
                onLoginClick: () => setLoginOpen(true),
                streamStatus: stream.status,
                alertCount: stream.events.length,
                onAlertsClick: () => setAlertsOpen(true),
            }),
            _jsxs("main", {
                className: "flex-1",
                children: [
                    page === 'home' && renderHome(),
                    page === 'workspaces' && user && !isDataOperator && _jsx(Workspaces, { onNavigate: handleNavigate, streamEvents: stream.events, streamStatus: stream.status }),
                    page === 'ai-agent' && _jsx(AIAgent, { streamStatus: stream.status }),
                    page === 'data-operator' && user && _jsx(DataOperator, { streamStatus: stream.status, streamHealth: stream.health, streamEvents: stream.events }),
                    page === 'company-details' && isCompanyOwner && _jsx(CompanyDetails, {}),
                    blockedPage && renderHome(),
                ],
            }),
            _jsx(Footer, {}),
            _jsx(AlertsDrawer, {
                open: alertsOpen,
                onClose: () => setAlertsOpen(false),
                events: stream.events,
                streamStatus: stream.status,
                health: stream.health,
            }),
            _jsx(LoginModal, {
                open: loginOpen,
                onClose: () => setLoginOpen(false),
                onRegisterClick: openRegister,
            }),
            _jsx(RegisterModal, {
                open: registerOpen,
                onClose: () => setRegisterOpen(false),
                onBackToLogin: backToLogin,
            }),
        ],
    });
}
export default function App() {
    return (_jsx(AuthProvider, { children: _jsx(AppContent, {}) }));
}
