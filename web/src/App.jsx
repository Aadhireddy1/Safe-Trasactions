import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { LayoutShell } from './components/LayoutShell';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { UrlScannerPage } from './pages/UrlScannerPage';
import { TransactionRiskPage } from './pages/TransactionRiskPage';
import { HistoryPage } from './pages/HistoryPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppRouter() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const [view, setView] = useState('landing'); // 'landing' | 'auth'
  const [authMode, setAuthMode] = useState('login');
  const [activePage, setActivePage] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex items-center justify-center text-sm font-bold">
        Initializing UPI Security Assessment System...
      </div>
    );
  }

  if (!isAuthenticated) {
    if (view === 'auth') {
      return <AuthPage initialMode={authMode} onBack={() => setView('landing')} />;
    }
    return (
      <LandingPage
        onGetStarted={() => {
          setAuthMode('register');
          setView('auth');
        }}
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setView('auth');
        }}
      />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'scanner':
        return <UrlScannerPage />;
      case 'transaction':
        return <TransactionRiskPage />;
      case 'history':
        return <HistoryPage />;
      case 'awareness':
        return <AwarenessPage />;
      case 'profile':
        return <ProfilePage onNavigate={setActivePage} />;
      case 'settings':
        return <SettingsPage onNavigate={setActivePage} />;
      case 'admin':
        return isAdmin ? <AdminDashboardPage /> : <DashboardPage onNavigate={setActivePage} />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <LayoutShell currentPage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </LayoutShell>
  );
}

function AuthSettingsBridge() {
  const { user, profile, isDemoMode } = useAuth();
  return (
    <SettingsProvider uid={user?.uid || profile?.uid} isDemoMode={isDemoMode}>
      <AppRouter />
    </SettingsProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthSettingsBridge />
    </AuthProvider>
  );
}
