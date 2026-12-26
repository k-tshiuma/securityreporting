/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User, Incident, ActiveView } from './types';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import IncidentReportingView from './components/IncidentReportingView';
import UserManagementView from './components/UserManagementView';
import { 
  Shield, 
  Menu, 
  LogOut, 
  User as UserIcon, 
  Bell, 
  Settings, 
  HelpCircle, 
  LayoutDashboard, 
  AlertOctagon, 
  Users, 
  PlusCircle, 
  CheckCircle2, 
  Database,
  Sliders
} from 'lucide-react';

export default function App() {
  // Authentication control state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('securikin_logged_in') === 'true';
  });
  
  const [sessionUser, setSessionUser] = useState<{ name: string; email: string }>(() => {
    const saved = localStorage.getItem('securikin_user_session');
    return saved ? JSON.parse(saved) : { name: 'Admin. Miller', email: 'admin@securikin.gov' };
  });

  // Active navigation view state
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    return (localStorage.getItem('securikin_active_view') as ActiveView) || 'dashboard';
  });

  // Mobile menu visibility toggle
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Core persistent collections
  const [users, setUsers] = useState<User[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);

  // Fetch initial data from Express API
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const uRes = await fetch('/api/users');
        if (uRes.ok) {
          const uData = await uRes.json();
          setUsers(uData);
        } else {
          console.error('Failed to fetch users:', uRes.statusText);
        }
      } catch (err) {
        console.error('Error fetching users:', err);
      }

      try {
        const iRes = await fetch('/api/incidents');
        if (iRes.ok) {
          const iData = await iRes.json();
          setIncidents(iData);
        } else {
          console.error('Failed to fetch incidents:', iRes.statusText);
        }
      } catch (err) {
        console.error('Error fetching incidents:', err);
      }
    };
    fetchInitialData();
  }, []);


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
        setIncidents(prev => [newIncident, ...prev]);
        // Redirect view back to main tracking dashboard
        setActiveView('dashboard');
        triggerToast(`ALERT: New Incident Case ${newIncident.id} dispatched!`, 'alert');
      } else {
        const errData = await response.json();
        triggerToast(`Failed to report incident: ${errData.error || response.statusText}`, 'alert');
      }
    } catch (error) {
      console.error('Error reporting incident:', error);
      triggerToast('Network error while reporting incident.', 'alert');
    }
  };

  const handleAddUser = async (newUser: User) => {
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newUser),
      });
      if (response.ok) {
        setUsers(prev => [newUser, ...prev]);
        triggerToast(`Personnel added: ${newUser.name} assigned status ${newUser.status}.`, 'success');
      } else {
        const errData = await response.json();
        triggerToast(`Failed to add user: ${errData.error || response.statusText}`, 'alert');
      }
    } catch (error) {
      console.error('Error adding user:', error);
      triggerToast('Network error while adding user.', 'alert');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setUsers(prev => prev.filter(u => u.id !== id));
        triggerToast('Personnel profile purged from central server.', 'info');
      } else {
        const errData = await response.json();
        triggerToast(`Failed to delete user: ${errData.error || response.statusText}`, 'alert');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      triggerToast('Network error while deleting user.', 'alert');
    }
  };

  const handleUpdateUserStatus = async (id: string, status: 'ACTIVE' | 'OFFLINE') => {
    try {
      const response = await fetch(`/api/users/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        setUsers(prev => prev.map(u => u.id === id ? { ...u, status, lastActivity: 'Just now' } : u));
        triggerToast(`Duty status updated to ${status}.`, 'info');
      } else {
        const errData = await response.json();
        triggerToast(`Failed to update status: ${errData.error || response.statusText}`, 'alert');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      triggerToast('Network error while updating status.', 'alert');
    }
  };




  const handleResetSystem = async () => {
    if (confirm('CAUTION: Reset safety metrics and personnel lists to factory state? All custom reports will be deleted.')) {
      try {
        const response = await fetch('/api/reset', {
          method: 'POST',
        });
        if (response.ok) {
          // Re-fetch clean bootstrap data from api
          const uRes = await fetch('/api/users');
          const iRes = await fetch('/api/incidents');
          if (uRes.ok && iRes.ok) {
            setUsers(await uRes.json());
            setIncidents(await iRes.json());
          }
          triggerToast('System database reset to initial defaults successfully.', 'info');
        } else {
          triggerToast('Failed to reset system database.', 'alert');
        }
      } catch (error) {
        console.error('Error resetting system:', error);
        triggerToast('Network error while resetting system.', 'alert');
      }
    }
  };

  // Render view controller switcher
  const renderActiveViewContent = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardView 
            incidents={incidents} 
            onNavigateToReport={() => setActiveView('incident-reporting')} 
          />
        );
      case 'incident-reporting':
        return (
          <IncidentReportingView 
            onAddIncident={handleAddIncident} 
          />
        );
      case 'user-management':
        return (
          <UserManagementView 
            users={users} 
            onAddUser={handleAddUser}
            onDeleteUser={handleDeleteUser}
            onUpdateUserStatus={handleUpdateUserStatus}
          />
        );
      case 'settings':
        return (
          <div className="bg-white border border-[#c6c6ca] p-6 rounded-xl space-y-6 text-left max-w-2xl mx-auto">
            <div>
              <h3 className="text-xl font-bold text-black select-none flex items-center gap-2">
                <Settings className="w-5.5 h-5.5 text-[#bb0112]" />
                System Settings
              </h3>
              <p className="text-xs text-[#76777b] mt-1">Configure SecuriKin tactical logging console preferences</p>
            </div>

            <div className="space-y-4 divide-y divide-[#eceef0]">
              <div className="pt-4 flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold text-black flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-black" />
                    State Backup Database
                  </p>
                  <p className="text-xs text-[#76777b] mt-0.5">Flush local storage metrics and clear active custom logs.</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetSystem}
                  className="bg-[#bb0112]/10 hover:bg-[#bb0112]/20 border border-[#bb0112] text-[#bb0112] text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Reset Memory
                </button>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold text-black flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    Simulation Mode
                  </p>
                  <p className="text-xs text-[#76777b] mt-0.5">Automate live mock incoming dispatch requests (every 60s)</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input type="checkbox" defaultChecked className="sr-only peer" />
                  <div className="w-11 h-6 bg-[#c6c6ca] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#76777b] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black" />
                </label>
              </div>

              <div className="pt-4 flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold text-black flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#ba1a1a]" />
                    MFA Verification Protection
                  </p>
                  <p className="text-xs text-[#76777b] mt-0.5">Force OTP sequence on high-severity alert dispatches</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-[#c6c6ca] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#76777b] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black" />
                </label>
              </div>
            </div>
          </div>
        );
      case 'support':
        return (
          <div className="bg-white border border-[#c6c6ca] p-6 rounded-xl space-y-6 text-left max-w-2xl mx-auto">
            <div>
              <h3 className="text-xl font-bold text-black select-none flex items-center gap-2">
                <HelpCircle className="w-5.5 h-5.5 text-black" />
                Agency Support Centre
              </h3>
              <p className="text-xs text-[#76777b] mt-1">24/7 Regional Command dispatch support directory & telemetry</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-[#c6c6ca] rounded-lg bg-[#f7f9fb] space-y-2">
                <p className="text-xs font-bold text-[#bb0112] uppercase tracking-wider">Urgent Phone Line</p>
                <p className="text-lg font-mono font-bold text-black">+243 812 345 678</p>
                <p className="text-[11px] text-[#45474a]">Direct patch line connecting all district precincts instantly.</p>
              </div>

              <div className="p-4 border border-[#c6c6ca] rounded-lg bg-[#f7f9fb] space-y-2">
                <p className="text-xs font-bold text-black uppercase tracking-wider">IT Operations Desk</p>
                <p className="text-sm font-semibold text-black">tech-support@securikin.gov</p>
                <p className="text-[11px] text-[#45474a]">Average diagnostic response time: under 12 minutes.</p>
              </div>
            </div>

            <div className="border-t border-[#eceef0] pt-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-black">Technical System Health</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 text-green-700 font-semibold bg-green-50 p-2.5 rounded border border-green-200">
                  <span className="w-2.5 h-2.5 bg-green-600 rounded-full animate-ping" />
                  Telemetry: Active / Live
                </div>
                <div className="flex items-center gap-2 text-green-700 font-semibold bg-green-50 p-2.5 rounded border border-green-200">
                  <span className="w-2.5 h-2.5 bg-green-600 rounded-full" />
                  TLS 1.3: Engaged
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Authenticated state flow guard is logged out
  if (!isLoggedIn) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex text-[#191c1e] font-sans bg-[#f7f9fb]">
      
      {/* Toast Notification alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-bounce max-w-sm w-full bg-[#1c1d1f] text-white p-4 rounded-xl border-2 border-[#bb0112] shadow-2xl flex items-center gap-3">
          <div className="p-1.5 bg-[#bb0112] rounded-lg">
            <AlertOctagon className="w-4 h-4 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[#ffdbca]">Console Notice</p>
            <p className="text-xs mt-0.5 font-bold text-white leading-normal">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Persistence Desktop Sidebar Navigation menu (Screen 2 aside) */}
      <aside className="hidden lg:flex flex-col h-screen sticky left-0 top-0 p-4 bg-[#f7f9fb] border-r border-[#c6c6ca] w-64 shrink-0 justify-between">
        <div className="space-y-6">
          <div className="px-2 py-4">
            <h1 className="text-2xl font-black text-black tracking-tight select-none flex items-center gap-2">
              <Shield className="w-7 h-7 text-[#bb0112] fill-current" />
              SecuriKin
            </h1>
            <p className="text-[10px] font-bold text-[#76777b] uppercase tracking-wider mt-1">
              Public Safety Coordinator
            </p>
          </div>

          <nav className="space-y-1 text-left">
            {/* Dashboard Navigation button trigger */}
            <button
              onClick={() => setActiveView('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'dashboard' 
                  ? 'bg-[#eceef0] text-black border border-[#c6c6ca]' 
                  : 'text-[#45474a] hover:bg-[#eceef0]/60 hover:text-black'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Dashboard
            </button>

            {/* Emergency Reporter navigation button trigger */}
            <button
              onClick={() => setActiveView('incident-reporting')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'incident-reporting' 
                  ? 'bg-[#eceef0] text-black border border-[#c6c6ca]' 
                  : 'text-[#45474a] hover:bg-[#eceef0]/60 hover:text-black'
              }`}
            >
              <AlertOctagon className="w-4 h-4 shrink-0" />
              Incident Reporting
            </button>

            {/* User management navigation button trigger */}
            <button
              onClick={() => setActiveView('user-management')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'user-management' 
                  ? 'bg-[#eceef0] text-black border border-[#c6c6ca]' 
                  : 'text-[#45474a] hover:bg-[#eceef0]/60 hover:text-black'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              User Management
            </button>


          </nav>
        </div>

        {/* Console operational control triggers */}
        <div className="pt-4 border-t border-[#c6c6ca] space-y-1">
          {/* Action Trigger for emergency reporting overlay bypass */}
          <button
            onClick={() => setActiveView('incident-reporting')}
            className="w-full flex items-center justify-center gap-2 bg-[#bb0112] hover:bg-[#93000b] text-white py-2.5 px-4 rounded-lg text-xs font-bold tracking-widest uppercase mb-4 shadow transition-all duration-150 active:scale-95"
          >
            <PlusCircle className="w-4 h-4 fill-current" />
            Quick Report
          </button>

          {/* Settings tab trigger */}
          <button
            onClick={() => setActiveView('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
              activeView === 'settings' 
                ? 'bg-[#eceef0] text-black border border-[#c6c6ca]' 
                : 'text-[#45474a] hover:bg-[#eceef0]/60 hover:text-black'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            Settings
          </button>

          {/* Help tab trigger */}
          <button
            onClick={() => setActiveView('support')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
              activeView === 'support' 
                ? 'bg-[#eceef0] text-black border border-[#c6c6ca]' 
                : 'text-[#45474a] hover:bg-[#eceef0]/60 hover:text-black'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            Support
          </button>

          {/* Logout sequence trigger */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-[#bb0112] hover:bg-red-50/60 transition-all text-left"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content body canvas */}
      <div className="flex-1 min-w-0 flex flex-col h-full min-h-0">
        
        {/* Sticky top portal status header bar */}
        <header className="bg-white h-16 px-4 md:px-6 sticky top-0 border-b border-[#c6c6ca] z-40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile menu trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-1.5 hover:bg-[#eceef0] rounded-lg transition-colors text-black"
              title="Navigation Menu"
            >
              <Menu className="w-5.5 h-5.5" />
            </button>
            <div className="hidden lg:flex flex-col">
              <h2 className="text-base font-bold text-black uppercase tracking-wider leading-none">
                {activeView === 'dashboard' ? 'Safety Analytics Dashboard' : 
                 activeView === 'incident-reporting' ? 'Reporter Intake' : 
                 activeView === 'user-management' ? 'Personnel Registry' : 
                 activeView === 'settings' ? 'Console Setup' : 
                 activeView === 'drone-management' ? 'Drone Response Hub' : 'Information Desk'}
              </h2>
              {activeView === 'dashboard' && (
                <span className="text-[10px] text-[#45474a] font-semibold mt-0.5 leading-none">
                  Real-time situational awareness and trend analysis.
                </span>
              )}
            </div>
            <h1 className="text-xl font-black text-black tracking-tight lg:hidden flex items-center gap-1">
              <Shield className="w-5 h-5 text-[#bb0112]" />
              SecuriKin
            </h1>
          </div>

          {/* Center notification desk indicators */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs text-[#76777b]">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
              <span className="hidden sm:block font-mono font-semibold uppercase tracking-wider">Secure Stream</span>
            </div>

            <button 
              type="button" 
              onClick={() => alert('No new notifications. Dispatch feeds are stable.')}
              className="p-1 text-[#76777b] hover:text-black hover:bg-[#eceef0] rounded-full transition-colors relative"
            >
              <Bell className="w-4.5 h-4.5" />
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#bb0112] rounded-full" />
            </button>

            {/* Profile widget */}
            <div className="flex items-center gap-2 pl-3 border-l border-[#c6c6ca]">
              <div className="p-1 bg-[#eceef0] rounded-full text-black">
                <UserIcon className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-bold text-black hidden sm:block">
                {sessionUser.name}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile slide drawer navigator panel */}
        {isMobileMenuOpen && (
          <>
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="fixed top-16 left-0 bottom-0 w-64 bg-white border-r border-[#c6c6ca] z-50 p-4 lg:hidden flex flex-col justify-between">
              <nav className="space-y-1.5 text-left">
                <button
                  onClick={() => { setActiveView('dashboard'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold tracking-wide ${
                    activeView === 'dashboard' ? 'bg-[#eceef0] text-black font-extrabold' : 'text-[#45474a]'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard Feed
                </button>
                <button
                  onClick={() => { setActiveView('incident-reporting'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold tracking-wide ${
                    activeView === 'incident-reporting' ? 'bg-[#eceef0] text-black font-extrabold' : 'text-[#45474a]'
                  }`}
                >
                  <AlertOctagon className="w-4 h-4" />
                  Request Dispatch
                </button>
                <button
                  onClick={() => { setActiveView('user-management'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold tracking-wide ${
                    activeView === 'user-management' ? 'bg-[#eceef0] text-black font-extrabold' : 'text-[#45474a]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Force Personnel
                </button>
                <button
                  onClick={() => { setActiveView('settings'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold ${
                    activeView === 'settings' ? 'bg-[#eceef0] text-black font-semibold' : 'text-[#45474a]'
                  }`}
                >
                  <Settings className="w-4 h-4 animate-spin-slow" />
                  Console Settings
                </button>
                <button
                  onClick={() => { setActiveView('support'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold ${
                    activeView === 'support' ? 'bg-[#eceef0] text-black font-semibold' : 'text-[#45474a]'
                  }`}
                >
                  <HelpCircle className="w-4 h-4" />
                  Help Support
                </button>
              </nav>

              <button
                onClick={() => { setIsLoggedIn(false); setIsMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-[#bb0112] border-t border-[#eceef0] pt-4"
              >
                <LogOut className="w-4 h-4" />
                Sign Out Session
              </button>
            </div>
          </>
        )}

        {/* Dynamic page client container view flow */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 min-h-0 overflow-y-auto">
          {renderActiveViewContent()}
        </main>

        {/* Main persistent footer */}
        <footer className="w-full py-2 px-6 bg-[#f2f4f6] border-t border-[#c6c6ca] flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-[#76777b] shrink-0">
          <div className="flex flex-col items-center md:items-start gap-1">
            <span className="font-bold uppercase tracking-wider text-black">SecuriKin</span>
            <p>© 2026 SecuriKin Public Safety Console. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap gap-4 md:gap-6 justify-center">
            <a href="#" onClick={(e) => { e.preventDefault(); alert('Safety Resources desk direct line: +243 000 001'); }} className="hover:text-black font-semibold transition-colors">Safety Resources</a>
            <a href="#" onClick={(e) => { e.preventDefault(); alert('Governed under local district laws.'); }} className="hover:text-black font-semibold transition-colors">Privacy Policy</a>
            <a href="#" onClick={(e) => { e.preventDefault(); alert('SecuriKin protocol operations agreement.'); }} className="hover:text-black font-semibold transition-colors">Terms of Service</a>
            <a href="#" onClick={(e) => { e.preventDefault(); alert('Support team dispatched in Gombe.'); }} className="hover:text-black font-semibold transition-colors">Contact Support</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
