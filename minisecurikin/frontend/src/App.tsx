/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Incident, ActiveView } from './types';
import LoginView from './components/LoginView';
import IncidentReportingView from './components/IncidentReportingView';
import { 
  Shield, 
  LogOut, 
  User as UserIcon, 
  Bell, 
  AlertOctagon
} from 'lucide-react';

export default function App() {
  // Authentication control state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('securikin_logged_in') === 'true';
  });
  
  const [sessionUser, setSessionUser] = useState<{ name: string; email: string }>(() => {
    const saved = localStorage.getItem('securikin_user_session');
    return saved ? JSON.parse(saved) : { name: 'Public User', email: 'citizen@securikin.org' };
  });

  // Active navigation view state
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    return (localStorage.getItem('securikin_active_view') as ActiveView) || 'incident-reporting';
  });

  // Toast notification alert state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'alert' } | null>(null);

  useEffect(() => {
    localStorage.setItem('securikin_logged_in', String(isLoggedIn));
    localStorage.setItem('securikin_user_session', JSON.stringify(sessionUser));
  }, [isLoggedIn, sessionUser]);

  useEffect(() => {
    localStorage.setItem('securikin_active_view', activeView);
  }, [activeView]);


  // Alert notifier timer handler
  const triggerToast = (message: string, type: 'success' | 'info' | 'alert' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // State handlers
  const handleLoginSuccess = (name: string, email: string) => {
    setSessionUser({ name, email });
    setIsLoggedIn(true);
    triggerToast(`Welcome back, ${name}. Console Secure Session initialized.`, 'success');
  };

  const handleLogout = () => {
    if(confirm('Are you sure you want to terminate this secure console session?')) {
      setIsLoggedIn(false);
      localStorage.removeItem('securikin_logged_in');
      localStorage.removeItem('securikin_user_session');
    }
  };

  const handleAddIncident = async (newIncident: Incident) => {
    try {
      const response = await fetch('/api/incidents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newIncident),
      });
      if (response.ok) {
        triggerToast(`Your incident report has been submitted successfully.`, 'success');
      } else {
        const errData = await response.json();
        triggerToast(`Failed to report incident: ${errData.error || response.statusText}`, 'alert');
      }
    } catch (error) {
      console.error('Error reporting incident:', error);
      triggerToast('Network error while reporting incident.', 'alert');
    }
  };

  // Render view controller switcher
  const renderActiveViewContent = () => {
    return (
      <IncidentReportingView 
        onAddIncident={handleAddIncident} 
      />
    );
  };

  // Authenticated state flow guard is logged out
  if (!isLoggedIn) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col text-[#191c1e] font-sans bg-[#f7f9fb]">
      
      {/* Toast Notification alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-bounce max-w-sm w-full bg-[#1c1d1f] text-white p-4 rounded-xl border-2 border-[#bb0112] shadow-2xl flex items-center gap-3">
          <div className="p-1.5 bg-[#bb0112] rounded-lg">
            <AlertOctagon className="w-4 h-4 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[#ffdbca]">Portal Notice</p>
            <p className="text-xs mt-0.5 font-bold text-white leading-normal">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Sticky top portal status header bar */}
      <header className="bg-white h-16 px-4 md:px-6 sticky top-0 border-b border-[#c6c6ca] z-40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-black text-black tracking-tight flex items-center gap-1.5">
            <Shield className="w-5.5 h-5.5 text-[#bb0112]" />
            SecuriKin Public Portal
          </h1>
        </div>

        {/* Center notification desk indicators & Logout */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs text-[#76777b]">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
            <span className="hidden sm:block font-mono font-semibold uppercase tracking-wider">Secure Connection</span>
          </div>

          {/* Profile widget */}
          <div className="flex items-center gap-2 pl-3 border-l border-[#c6c6ca]">
            <div className="p-1 bg-[#eceef0] rounded-full text-black">
              <UserIcon className="w-4.5 h-4.5" />
            </div>
            <span className="text-xs font-bold text-black hidden sm:block">
              {sessionUser.name}
            </span>
          </div>

          {/* Header logout button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#bb0112] bg-red-50 hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main content body canvas */}
      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto min-h-0 overflow-hidden flex flex-col">
        {renderActiveViewContent()}
      </main>

      {/* Main persistent footer */}
      <footer className="w-full py-6 px-6 bg-[#f2f4f6] border-t border-[#c6c6ca] flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-[#76777b]">
        <div className="flex flex-col items-center md:items-start gap-1">
          <span className="font-bold uppercase tracking-wider text-black">SecuriKin Public Portal</span>
          <p>© 2026 SecuriKin Incident Reporting Desk. All rights reserved.</p>
        </div>
        <div className="flex flex-wrap gap-4 md:gap-6 justify-center">
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Safety Resources desk direct line: +243 000 001'); }} className="hover:text-black font-semibold transition-colors">Safety Resources</a>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Governed under local district laws.'); }} className="hover:text-black font-semibold transition-colors">Privacy Policy</a>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('SecuriKin protocol operations agreement.'); }} className="hover:text-black font-semibold transition-colors">Terms of Service</a>
        </div>
      </footer>
    </div>
  );
}

