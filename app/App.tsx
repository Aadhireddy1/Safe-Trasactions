import React, { useEffect, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import type { User } from 'firebase/auth';
import { getDefaultApiBaseUrl } from './src/config/apiConfig';
import { AppSettingsProvider, useAppSettings } from './src/context/AppSettingsContext';
import {
  isRegistrationInProgress,
  subscribeAuthState,
  trackFirebaseEvent
} from './src/services/firebaseService';
import { useResponsiveLayout } from './src/components/UiComponents';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { TxAnalyzerScreen } from './src/screens/TxAnalyzerScreen';
import { IncidentsScreen } from './src/screens/IncidentsScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { AwarenessScreen } from './src/screens/AwarenessScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { AuthGateScreen } from './src/screens/AuthGateScreen';
import { LandingPageScreen } from './src/screens/LandingPageScreen';
import { colors } from './src/theme/theme';

type TabKey =
  | 'dashboard'
  | 'scanner'
  | 'analyzer'
  | 'incidents'
  | 'history'
  | 'awareness'
  | 'settings';

function AppShell() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(getDefaultApiBaseUrl());
  const [refreshToken, setRefreshToken] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [demoSession, setDemoSession] = useState(false);
  const [guestScreen, setGuestScreen] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const { isDesktop } = useResponsiveLayout();
  const { theme, t } = useAppSettings();

  const tabs: Array<{ key: TabKey; label: string; subtitle: string }> = [
    { key: 'dashboard', label: t.navDashboard, subtitle: t.subDashboard },
    { key: 'scanner', label: t.navScanner, subtitle: t.subScanner },
    { key: 'analyzer', label: t.navAnalyzer, subtitle: t.subAnalyzer },
    { key: 'incidents', label: t.navIncidents, subtitle: t.subIncidents },
    { key: 'history', label: t.navHistory, subtitle: t.subHistory },
    { key: 'awareness', label: t.navAwareness, subtitle: t.subAwareness },
    { key: 'settings', label: t.navSettings, subtitle: t.subSettings }
  ];

  useEffect(() => {
    const unsubscribe = subscribeAuthState((authUser) => {
      if (isRegistrationInProgress()) {
        return;
      }
      setUser(authUser);
      setAuthResolved(true);
      if (authUser) {
        setDemoSession(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    trackFirebaseEvent('screen_view', { screen_name: activeTab });
  }, [activeTab]);

  if (!authResolved) {
    return (
      <SafeAreaView style={[styles.authLoadingRoot, { backgroundColor: theme.bg }]}>
        <StatusBar barStyle="light-content" backgroundColor={theme.navy} />
        <Text style={[styles.authLoadingText, { color: theme.textSecondary }]}>
          Initializing UPI Shield...
        </Text>
      </SafeAreaView>
    );
  }

  if (!user && !demoSession) {
    if (guestScreen === 'landing') {
      return (
        <SafeAreaView style={[styles.authGateWrap, { backgroundColor: theme.bg }]}>
          <StatusBar barStyle="light-content" backgroundColor={theme.navy} />
          <LandingPageScreen
            onGetStarted={() => {
              setAuthInitialMode('REGISTER');
              setGuestScreen('auth');
            }}
            onSignIn={() => {
              setAuthInitialMode('LOGIN');
              setGuestScreen('auth');
            }}
            onContinueDemo={() => setDemoSession(true)}
          />
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView style={[styles.authGateWrap, { backgroundColor: theme.bg }]}>
        <StatusBar barStyle="light-content" backgroundColor={theme.navy} />
        <AuthGateScreen
          initialMode={authInitialMode}
          onBackToLanding={() => setGuestScreen('landing')}
          onContinueDemo={() => setDemoSession(true)}
        />
      </SafeAreaView>
    );
  }

  const bumpRefresh = () => setRefreshToken((n) => n + 1);
  const currentTab = tabs.find((tab) => tab.key === activeTab) || tabs[0];

  const renderActiveScreen = () => {
    if (activeTab === 'dashboard') {
      return (
        <DashboardScreen
          apiBaseUrl={apiBaseUrl}
          refreshToken={refreshToken}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      );
    }
    if (activeTab === 'scanner') {
      return <ScannerScreen apiBaseUrl={apiBaseUrl} onMutated={bumpRefresh} />;
    }
    if (activeTab === 'analyzer') {
      return <TxAnalyzerScreen apiBaseUrl={apiBaseUrl} onMutated={bumpRefresh} />;
    }
    if (activeTab === 'incidents') {
      return <IncidentsScreen apiBaseUrl={apiBaseUrl} onMutated={bumpRefresh} />;
    }
    if (activeTab === 'history') {
      return <HistoryScreen apiBaseUrl={apiBaseUrl} refreshToken={refreshToken} />;
    }
    if (activeTab === 'awareness') {
      return <AwarenessScreen apiBaseUrl={apiBaseUrl} onMutated={bumpRefresh} />;
    }
    return (
      <SettingsScreen
        user={user}
        apiBaseUrl={apiBaseUrl}
        onChangeApiBaseUrl={setApiBaseUrl}
        demoSession={demoSession}
        onExitDemoSession={() => setDemoSession(false)}
      />
    );
  };

  if (isDesktop) {
    return (
      <SafeAreaView style={[styles.desktopRoot, { backgroundColor: theme.bg }]}>
        <StatusBar barStyle="light-content" backgroundColor={theme.navy} />

        <View style={[styles.sidebar, { backgroundColor: theme.navy, borderRightColor: theme.navyLight }]}>
          <View style={[styles.sidebarBrand, { borderBottomColor: theme.navyLight }]}>
            <View style={styles.brandRow}>
              <View style={[styles.brandMark, { backgroundColor: theme.accent }]}>
                <Text style={styles.brandMarkText}>US</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sidebarTitle}>{t.brandTitle}</Text>
                <Text style={styles.sidebarDesc}>{t.brandDesc}</Text>
              </View>
            </View>
          </View>

          <View style={styles.sidebarNav}>
            <Text style={styles.navGroupLabel}>{t.modulesGroup}</Text>
            {tabs.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.sidebarItem,
                    active && {
                      backgroundColor: theme.navyLight,
                      borderLeftWidth: 3,
                      borderLeftColor: theme.accent
                    }
                  ]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <View
                    style={[
                      styles.navDot,
                      { backgroundColor: active ? theme.accent : '#475569' }
                    ]}
                  />
                  <Text style={[styles.sidebarItemText, active && styles.sidebarItemTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.desktopMain, { backgroundColor: theme.bg }]}>
          <View
            style={[
              styles.desktopTopBar,
              { backgroundColor: theme.card, borderBottomColor: theme.border }
            ]}
          >
            <View style={styles.topBarLeft}>
              <Text style={[styles.pageTitle, { color: theme.textPrimary }]}>{currentTab.label}</Text>
              <Text style={[styles.pageSubtitle, { color: theme.textMuted }]}>{currentTab.subtitle}</Text>
            </View>
          </View>

          <View style={[styles.desktopContentWrap, { backgroundColor: theme.bg }]}>
            <View style={styles.desktopContentInner}>{renderActiveScreen()}</View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.navy }]}>
      <StatusBar barStyle="light-content" backgroundColor={theme.navy} />
      <View
        style={[
          styles.topHeader,
          { backgroundColor: theme.navy, borderBottomColor: theme.navyLight }
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.brandTitle}>{t.brandTitle}</Text>
          <Text style={styles.brandSub}>{t.brandDesc}</Text>
        </View>
      </View>

      <View style={[styles.contentWrap, { backgroundColor: theme.bg }]}>
        <View style={styles.contentInner}>{renderActiveScreen()}</View>
      </View>

      <View style={[styles.tabBar, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, active && { backgroundColor: theme.tabActiveBg }]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: theme.textMuted },
                  active && { color: theme.accentDark, fontWeight: '800' }
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <AppSettingsProvider>
      <AppShell />
    </AppSettingsProvider>
  );
}

const styles = StyleSheet.create({
  authLoadingRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  authLoadingText: {
    fontSize: 14,
    fontWeight: '700'
  },
  authGateWrap: {
    flex: 1
  },
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.bg
  },
  sidebar: {
    width: 244,
    backgroundColor: colors.navy,
    borderRightWidth: 1,
    borderRightColor: colors.navyLight,
    paddingVertical: 20,
    paddingHorizontal: 14
  },
  sidebarBrand: {
    paddingHorizontal: 8,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.navyLight
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandMarkText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5
  },
  navDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 10
  },
  sidebarEyebrow: {
    color: '#38BDF8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9
  },
  sidebarTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 1
  },
  sidebarDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2
  },
  sidebarNav: {
    flex: 1,
    paddingTop: 18
  },
  navGroupLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    paddingHorizontal: 10,
    marginBottom: 8
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4
  },
  sidebarItemText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600'
  },
  sidebarItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  sidebarFooter: {
    backgroundColor: colors.navyLight,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.slate
  },
  footerLabel: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7
  },
  footerValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2
  },
  footerSub: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
    marginBottom: 10
  },
  sidebarConfigBtn: {
    backgroundColor: colors.accentDark,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center'
  },
  sidebarConfigBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700'
  },
  footerDisclaimer: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 10,
    lineHeight: 14
  },
  desktopMain: {
    flex: 1,
    backgroundColor: colors.bg
  },
  desktopTopBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 28,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  topBarLeft: {
    flex: 1
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary
  },
  pageSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.safe
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary
  },
  topBarBtn: {
    backgroundColor: colors.navy,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8
  },
  topBarBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700'
  },
  desktopContentWrap: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.bg
  },
  desktopContentInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1360
  },
  safeArea: { flex: 1, backgroundColor: colors.navy },
  topHeader: {
    backgroundColor: colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.navyLight
  },
  headerLeft: { flex: 1, paddingRight: 10 },
  brandTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  brandSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  configBtn: {
    backgroundColor: colors.navyLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.slate
  },
  configBtnText: { color: '#E2E8F0', fontSize: 11, fontWeight: '700' },
  contentWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center'
  },
  contentInner: {
    flex: 1,
    width: '100%',
    maxWidth: 960
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 6,
    paddingHorizontal: 4
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8
  },
  tabText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted
  }
});
