import React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import type { User } from 'firebase/auth';
import { getDefaultApiBaseUrl } from '../config/apiConfig';
import { firebaseConfig } from '../config/firebaseConfig';
import { useAppSettings } from '../context/AppSettingsContext';
import { LANGUAGES } from '../i18n/translations';
import { THEMES, ThemeId } from '../theme/theme';
import { FirebaseAccountPanel } from '../components/FirebaseAccountPanel';
import { PageIntroBanner, ResponsiveColumns, RiskBadge, SectionCard, useResponsiveLayout } from '../components/UiComponents';

const THEME_LIST = Object.values(THEMES);

export function SettingsScreen({
  user,
  apiBaseUrl,
  onChangeApiBaseUrl,
  demoSession = false,
  onExitDemoSession
}: {
  user: User | null;
  apiBaseUrl: string;
  onChangeApiBaseUrl: (url: string) => void;
  demoSession?: boolean;
  onExitDemoSession?: () => void;
}) {
  const { prefs, theme, t, setThemeId, setLanguage, updatePrefs, resetPrefs } = useAppSettings();
  const { isDesktop } = useResponsiveLayout();

  const themeCard = (
    <SectionCard title={t.settingsThemeTitle} subtitle={t.settingsThemeSub}>
      <View style={styles.themeGrid}>
        {THEME_LIST.map((item) => {
          const active = prefs.themeId === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.themeOption,
                {
                  backgroundColor: item.bg,
                  borderColor: active ? theme.accent : item.border,
                  borderWidth: active ? 2 : 1
                }
              ]}
              onPress={() => setThemeId(item.id as ThemeId)}
            >
              <View style={[styles.miniPreview, { borderColor: item.border, backgroundColor: item.bg }]}>
                <View style={[styles.miniSidebar, { backgroundColor: item.navy }]}>
                  <View style={[styles.miniDot, { backgroundColor: item.accent }]} />
                </View>
                <View style={styles.miniBody}>
                  <View style={[styles.miniCard, { backgroundColor: item.card, borderColor: item.border }]} />
                  <View style={[styles.miniCardShort, { backgroundColor: item.accent }]} />
                </View>
                {active ? (
                  <View style={[styles.activeTag, { backgroundColor: theme.accent }]}>
                    <Text style={styles.activeTagText}>ACTIVE</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.themeName, { color: item.textPrimary }]}>{item.name}</Text>
              <Text style={[styles.themeDesc, { color: item.textSecondary }]}>{item.description}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SectionCard>
  );

  const languageCard = (
    <SectionCard title={t.settingsLangTitle} subtitle={t.settingsLangSub}>
      <View style={styles.langGrid}>
        {LANGUAGES.map((lang) => {
          const active = prefs.language === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              style={[
                styles.langOption,
                {
                  backgroundColor: active ? theme.tabActiveBg : theme.surfaceMuted,
                  borderColor: active ? theme.accent : theme.border,
                  borderWidth: active ? 2 : 1
                }
              ]}
              onPress={() => setLanguage(lang.code)}
            >
              <Text style={[styles.langNative, { color: theme.textPrimary }]}>{lang.nativeName}</Text>
              <Text style={[styles.langMeta, { color: theme.textSecondary }]}>
                {lang.name} • {lang.regionNote}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SectionCard>
  );

  const extrasCard = (
    <SectionCard title={t.settingsExtraTitle} subtitle={t.settingsExtraSub}>
      <View style={[styles.toggleRow, { borderBottomColor: theme.border }]}>
        <View style={styles.toggleInfo}>
          <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>{t.compactModeLabel}</Text>
          <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
            Tightens padding inside cards and lists for high-density data review
          </Text>
        </View>
        <Switch
          value={prefs.compactMode}
          onValueChange={(val) => updatePrefs({ compactMode: val })}
          trackColor={{ false: '#CBD5E1', true: theme.accent }}
          thumbColor={prefs.compactMode ? '#FFFFFF' : '#F8FAFC'}
        />
      </View>

      <View style={[styles.toggleRow, { borderBottomColor: theme.border }]}>
        <View style={styles.toggleInfo}>
          <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>{t.autoSyncLabel}</Text>
          <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
            Automatically mirror new scans and risk evaluations to Firestore
          </Text>
        </View>
        <Switch
          value={prefs.autoSyncFirebase}
          onValueChange={(val) => updatePrefs({ autoSyncFirebase: val })}
          trackColor={{ false: '#CBD5E1', true: theme.accent }}
          thumbColor={prefs.autoSyncFirebase ? '#FFFFFF' : '#F8FAFC'}
        />
      </View>

      <View style={[styles.toggleRow, { borderBottomColor: theme.border }]}>
        <View style={styles.toggleInfo}>
          <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>{t.strictAlertsLabel}</Text>
          <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
            Emphasizes caution banners whenever risk exceeds your selected threshold
          </Text>
        </View>
        <Switch
          value={prefs.highlightStrictAlerts}
          onValueChange={(val) => updatePrefs({ highlightStrictAlerts: val })}
          trackColor={{ false: '#CBD5E1', true: theme.accent }}
          thumbColor={prefs.highlightStrictAlerts ? '#FFFFFF' : '#F8FAFC'}
        />
      </View>

      <View style={styles.thresholdWrap}>
        <Text style={[styles.toggleLabel, { color: theme.textPrimary, marginBottom: 8 }]}>
          {t.riskThresholdLabel}
        </Text>
        <View style={styles.thresholdRow}>
          {(['STANDARD', 'STRICT'] as const).map((mode) => {
            const active = prefs.riskThreshold === mode;
            return (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.thresholdPill,
                  {
                    backgroundColor: active ? theme.navy : theme.surfaceMuted,
                    borderColor: active ? theme.accent : theme.border
                  }
                ]}
                onPress={() => updatePrefs({ riskThreshold: mode })}
              >
                <Text style={[styles.thresholdText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                  {mode === 'STANDARD' ? 'Standard (Medium >= 30 / High >= 65)' : 'Strict (Early Alert >= 20)'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: theme.slate }]}
          onPress={() => onChangeApiBaseUrl(getDefaultApiBaseUrl())}
        >
          <Text style={styles.btnText}>Reset API URL to Default</Text>
        </TouchableOpacity>
        {demoSession && !user && onExitDemoSession ? (
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: theme.navy }]}
            onPress={onExitDemoSession}
          >
            <Text style={styles.btnText}>Switch to Sign In Screen</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.resetBtn, { borderColor: theme.critical }]}
          onPress={resetPrefs}
        >
          <Text style={[styles.resetBtnText, { color: theme.critical }]}>{t.resetDefaults}</Text>
        </TouchableOpacity>
      </View>
    </SectionCard>
  );

  const cloudCard = (
    <SectionCard title={t.settingsCloudTitle} subtitle={t.settingsCloudSub}>
      <View style={styles.panelWrap}>
        <FirebaseAccountPanel
          user={user}
          apiBaseUrl={apiBaseUrl}
          onChangeApiBaseUrl={onChangeApiBaseUrl}
        />
      </View>
      <View style={[styles.metaFooter, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
        <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
          Platform: {Platform.OS.toUpperCase()} • Firebase Project: {firebaseConfig.projectId}
        </Text>
        <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
          Android Package: {firebaseConfig.androidClient.packageName}
        </Text>
      </View>
    </SectionCard>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="WORKSPACE & CLOUD CONFIGURATION"
        title="Appearance, Localization & Firebase Preferences"
        subtitle="Customize color themes, interface language, risk sensitivity thresholds, and safe-trasactions cloud sync."
        rightSlot={
          <RiskBadge level="LOW" label={`${theme.name} • ${prefs.language.toUpperCase()}`} />
        }
      />
      <ResponsiveColumns
        leftFlex={1}
        rightFlex={1.05}
        left={
          <View>
            {themeCard}
            {languageCard}
          </View>
        }
        right={
          <View>
            {extrasCard}
            {cloudCard}
          </View>
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { padding: 24, paddingBottom: 40 },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  themeOption: {
    flex: 1,
    minWidth: 200,
    borderRadius: 12,
    padding: 12
  },
  miniPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 10,
    paddingRight: 6
  },
  miniSidebar: {
    width: 18,
    height: '100%',
    alignItems: 'center',
    paddingTop: 6
  },
  miniDot: {
    width: 8,
    height: 4,
    borderRadius: 2
  },
  miniBody: {
    flex: 1,
    paddingHorizontal: 8,
    gap: 4
  },
  miniCard: {
    height: 10,
    borderRadius: 3,
    borderWidth: 1
  },
  miniCardShort: {
    width: '45%',
    height: 5,
    borderRadius: 3
  },
  activeTag: {
    marginLeft: 'auto',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999
  },
  activeTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800'
  },
  themeName: {
    fontSize: 14,
    fontWeight: '800'
  },
  themeDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  langOption: {
    flex: 1,
    minWidth: 180,
    borderRadius: 10,
    padding: 12
  },
  langNative: {
    fontSize: 16,
    fontWeight: '800'
  },
  langMeta: {
    fontSize: 11,
    marginTop: 2
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12
  },
  toggleInfo: {
    flex: 1
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700'
  },
  toggleSub: {
    fontSize: 11,
    marginTop: 2
  },
  thresholdWrap: {
    marginTop: 12
  },
  thresholdRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  thresholdPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1
  },
  thresholdText: {
    fontSize: 12,
    fontWeight: '700'
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16
  },
  secondaryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700'
  },
  resetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '700'
  },
  panelWrap: {
    borderRadius: 10,
    overflow: 'hidden'
  },
  metaFooter: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4
  },
  metaLine: {
    fontSize: 11
  }
});
