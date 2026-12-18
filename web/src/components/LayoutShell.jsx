import React, { useState } from 'react';
import {
  Shield,
  LayoutDashboard,
  Link2,
  Activity,
  History,
  BookOpen,
  User,
  Settings,
  Lock,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export function LayoutShell({ currentPage, onNavigate, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, isAdmin, isDemoMode, logout } = useAuth();
  const { t } = useSettings();

  const navItems = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'scanner', label: t.navScanner, icon: Link2 },
    { id: 'transaction', label: t.navTransaction, icon: Activity },
    { id: 'history', label: t.navHistory, icon: History },
    { id: 'awareness', label: t.navAwareness, icon: BookOpen },
    { id: 'profile', label: t.navProfile, icon: User },
    { id: 'settings', label: t.navSettings, icon: Settings }
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: t.navAdmin, icon: Lock });
  }

  const handleSelect = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-navy-900 text-white border-r border-navy-800">
        <div className="px-5 py-5 border-b border-navy-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyber-blue to-cyber-teal flex items-center justify-center shadow-sm">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-white">{t.brandTitle}</h1>
            <p className="text-[11px] text-slate-400">{t.brandSub}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-navy-800 text-white border-l-4 border-cyber-blue'
                    : 'text-slate-300 hover:bg-navy-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-cyber-blue' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-navy-800 space-y-3">
          <div className="rounded-xl bg-navy-800/70 p-3">
            <p className="text-xs font-bold text-white truncate">
              {profile?.displayName || 'User'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {isDemoMode ? 'Offline Evaluation Mode' : profile?.email || ''}
            </p>
            <span className="inline-block mt-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-cyber-blue/20 text-cyber-blue">
              {profile?.role === 'admin' ? 'Admin' : 'Standard User'}
            </span>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-300 hover:bg-red-500/10 hover:text-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-navy-900">
                {navItems.find((i) => i.id === currentPage)?.label || t.navDashboard}
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                {t.headerDisclaimer}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSelect('settings')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-navy-900 transition-colors"
              title="Settings & Preferences"
            >
              <Settings className="w-3.5 h-3.5 text-cyber-blue" />
              <span className="hidden sm:inline">{t.btnSettings}</span>
            </button>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.btnSignOut}</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-navy-900 text-white px-4 py-3 space-y-1 border-b border-navy-800">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    active ? 'bg-navy-800 text-cyber-blue' : 'text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-300"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
