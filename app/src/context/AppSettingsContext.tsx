import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { THEMES, ThemeId, ThemePalette } from '../theme/theme';
import { LanguageCode, TRANSLATIONS, TranslationStrings } from '../i18n/translations';
import { firebaseAuth, syncUserPreferencesToFirestore } from '../services/firebaseService';

export type RiskThresholdMode = 'STANDARD' | 'STRICT';

export interface AppPreferences {
  themeId: ThemeId;
  language: LanguageCode;
  compactMode: boolean;
  autoSyncFirebase: boolean;
  highlightStrictAlerts: boolean;
  riskThreshold: RiskThresholdMode;
}

const DEFAULT_PREFS: AppPreferences = {
  themeId: 'ocean_light',
  language: 'en',
  compactMode: false,
  autoSyncFirebase: true,
  highlightStrictAlerts: true,
  riskThreshold: 'STANDARD'
};

const STORAGE_KEY = 'upi_shield_preferences_v1';

function loadSavedPreferences(): AppPreferences {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppPreferences>;
        return {
          ...DEFAULT_PREFS,
          ...parsed,
          themeId: parsed.themeId && THEMES[parsed.themeId] ? parsed.themeId : DEFAULT_PREFS.themeId,
          language:
            parsed.language && TRANSLATIONS[parsed.language] ? parsed.language : DEFAULT_PREFS.language
        };
      }
    } catch (_err) {
      // ignore storage errors
    }
  }
  return DEFAULT_PREFS;
}

interface AppSettingsContextValue {
  prefs: AppPreferences;
  theme: ThemePalette;
  t: TranslationStrings;
  setThemeId: (themeId: ThemeId) => void;
  setLanguage: (language: LanguageCode) => void;
  updatePrefs: (patch: Partial<AppPreferences>) => void;
  resetPrefs: () => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue>({
  prefs: DEFAULT_PREFS,
  theme: THEMES.ocean_light,
  t: TRANSLATIONS.en,
  setThemeId: () => undefined,
  setLanguage: () => undefined,
  updatePrefs: () => undefined,
  resetPrefs: () => undefined
});

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AppPreferences>(loadSavedPreferences);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch (_err) {
        // ignore quota errors
      }
    }
    if (firebaseAuth.currentUser) {
      syncUserPreferencesToFirestore(prefs as unknown as Record<string, unknown>).catch(() => null);
    }
  }, [prefs]);

  const theme = THEMES[prefs.themeId] || THEMES.ocean_light;
  const t = TRANSLATIONS[prefs.language] || TRANSLATIONS.en;

  const updatePrefs = (patch: Partial<AppPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const resetPrefs = () => {
    setPrefs(DEFAULT_PREFS);
  };

  return (
    <AppSettingsContext.Provider
      value={{
        prefs,
        theme,
        t,
        setThemeId: (themeId) => updatePrefs({ themeId }),
        setLanguage: (language) => updatePrefs({ language }),
        updatePrefs,
        resetPrefs
      }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  return useContext(AppSettingsContext);
}
