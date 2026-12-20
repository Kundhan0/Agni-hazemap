import { useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LoginModal from '@/components/LoginModal';
import RegisterModal from '@/components/RegisterModal';
import Home from '@/pages/Home';
import Workspaces from '@/pages/Workspaces';
import AIAgent from '@/pages/AIAgent';
import DataOperator from '@/pages/DataOperator';

export type Page = 'home' | 'workspaces' | 'ai-agent' | 'data-operator';

function AppContent() {
  const { user } = useAuth();
  const [page, setPage] = useState<Page>('home');
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);

  const handleNavigate = (target: Page) => {
    if ((target === 'workspaces' || target === 'data-operator') && !user) {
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

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header
        currentPage={page}
        onNavigate={handleNavigate}
        onLoginClick={() => setLoginOpen(true)}
      />

      <main className="flex-1">
        {page === 'home' && (
          <Home
            onNavigate={handleNavigate}
            onLoginClick={() => setLoginOpen(true)}
            onAIAgentClick={() => handleNavigate('ai-agent')}
          />
        )}
        {page === 'workspaces' && user && <Workspaces onNavigate={handleNavigate} />}
        {page === 'ai-agent' && <AIAgent />}
        {page === 'data-operator' && user && <DataOperator />}
        {page === 'workspaces' && !user && <Home onNavigate={handleNavigate} onLoginClick={() => setLoginOpen(true)} onAIAgentClick={() => handleNavigate('ai-agent')} />}
        {page === 'data-operator' && !user && <Home onNavigate={handleNavigate} onLoginClick={() => setLoginOpen(true)} onAIAgentClick={() => handleNavigate('ai-agent')} />}
      </main>

      <Footer />

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onRegisterClick={openRegister}
      />
      <RegisterModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onBackToLogin={backToLogin}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
