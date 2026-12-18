import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, doc, getDoc, updateDoc } from '../firebase/config';
import { THEMES, TRANSLATIONS } from '../utils/i18n';

const PREFS_STORAGE_KEY = 'upi_shield_preferences_v1';

const DEFAULT_PREFS = {
  themeId: 'ocean_light',
  language: 'en',
  compactMode: false,
  autoSyncFirebase: true,
  highlightStrictAlerts: true,
  riskThreshold: 'STANDARD' // 'STANDARD' | 'STRICT'
};

function readSavedPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      themeId: THEMES[parsed.themeId] ? parsed.themeId : DEFAULT_PREFS.themeId,
      language: TRANSLATIONS[parsed.language] ? parsed.language : DEFAULT_PREFS.language
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children, uid, isDemoMode }) {
  const [prefs, setPrefs] = useState(readSavedPrefs);

  // Apply theme and density attributes to root document immediately
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.themeId;
    document.documentElement.dataset.compact = prefs.compactMode ? 'true' : 'false';
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  // Pull cloud preferences when a real Firebase user signs in
  useEffect(() => {
    if (!uid || isDemoMode || !auth.currentUser) return;
    let active = true;
    getDoc(doc(db, 'users', uid))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const remote = snap.data()?.preferences;
        if (remote && typeof remote === 'object') {
          setPrefs((prev) => ({
            ...prev,
            ...remote,
            themeId: THEMES[remote.themeId] ? remote.themeId : prev.themeId,
            language: TRANSLATIONS[remote.language] ? remote.language : prev.language
          }));
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [uid, isDemoMode]);

  const persistRemote = (nextPrefs) => {
    if (!uid || isDemoMode || !auth.currentUser) return;
    updateDoc(doc(db, 'users', uid), { preferences: nextPrefs }).catch(() => null);
  };

  const updatePrefs = (patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      persistRemote(next);
      return next;
    });
  };

  const resetPrefs = () => {
    setPrefs(DEFAULT_PREFS);
    persistRemote(DEFAULT_PREFS);
  };

  const theme = THEMES[prefs.themeId] || THEMES.ocean_light;
  const t = TRANSLATIONS[prefs.language] || TRANSLATIONS.en;

  return (
    <SettingsContext.Provider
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
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
