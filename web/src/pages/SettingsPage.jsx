import React, { useState } from 'react';
import {
  Palette,
  Globe,
  SlidersHorizontal,
  User,
  RotateCcw,
  Trash2,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, THEMES } from '../utils/i18n';
import { clearLocalAssessmentsSnapshot } from '../services/assessmentService';

const THEME_LIST = Object.values(THEMES);

export function SettingsPage({ onNavigate }) {
  const { prefs, theme, t, setThemeId, setLanguage, updatePrefs, resetPrefs } = useSettings();
  const { user, profile, isDemoMode } = useAuth();
  const [notice, setNotice] = useState('');

  const handleClearCache = () => {
    clearLocalAssessmentsSnapshot(user?.uid || profile?.uid);
    setNotice('Offline assessment cache cleared.');
  };

  const handleResetAll = () => {
    resetPrefs();
    setNotice('All appearance, language, and alert preferences restored to defaults.');
  };

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="cyber-card p-6 bg-navy-900 text-white border-navy-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-cyber-teal">
            {t.settingsBannerEyebrow}
          </p>
          <h3 className="text-lg font-extrabold text-white mt-1">{t.settingsBannerTitle}</h3>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">{t.settingsBannerSub}</p>
        </div>
        <div className="shrink-0 flex flex-wrap gap-2">
          <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-navy-800 border border-navy-700 text-cyber-blue">
            {theme.name} • {prefs.language.toUpperCase()}
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Themes + Languages */}
        <div className="space-y-6">
          <div className="cyber-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-navy-900">{t.settingsThemeTitle}</h4>
                <p className="text-xs text-slate-500">{t.settingsThemeSub}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {THEME_LIST.map((item) => {
                const active = prefs.themeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setThemeId(item.id);
                      setNotice(`Theme switched to ${item.name}.`);
                    }}
                    className={`p-3.5 rounded-xl text-left border-2 transition-all ${
                      active ? 'border-cyber-blue ring-2 ring-sky-500/20' : 'border-slate-200 hover:border-slate-300'
                    }`}
                    style={{ backgroundColor: item.bg, color: item.isDark ? '#F8FAFC' : '#0F172A' }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: item.navy }} />
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: item.accent }} />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-400/40"
                          style={{ backgroundColor: item.card }}
                        />
                      </div>
                      {active && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyber-blue text-white">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-extrabold">{item.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{item.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="cyber-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-cyber-teal flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-navy-900">{t.settingsLangTitle}</h4>
                <p className="text-xs text-slate-500">{t.settingsLangSub}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {LANGUAGES.map((lang) => {
                const active = prefs.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code);
                      setNotice(`Language updated to ${lang.name} (${lang.nativeName}).`);
                    }}
                    className={`p-3.5 rounded-xl text-left border-2 transition-all ${
                      active
                        ? 'border-cyber-blue bg-sky-50/70'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-extrabold text-navy-900">{lang.nativeName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {lang.name} • {lang.regionNote}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Security & Alert Preferences + Data/Account */}
        <div className="space-y-6">
          <div className="cyber-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-navy-900">{t.settingsSecurityTitle}</h4>
                <p className="text-xs text-slate-500">{t.settingsSecuritySub}</p>
              </div>
            </div>

            {[
              {
                key: 'compactMode',
                label: t.compactLabel,
                sub: t.compactSub,
                checked: prefs.compactMode
              },
              {
                key: 'autoSyncFirebase',
                label: t.autoSyncLabel,
                sub: t.autoSyncSub,
                checked: prefs.autoSyncFirebase
              },
              {
                key: 'highlightStrictAlerts',
                label: t.strictAlertsLabel,
                sub: t.strictAlertsSub,
                checked: prefs.highlightStrictAlerts
              }
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-navy-900">{toggle.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{toggle.sub}</p>
                </div>
                <input
                  type="checkbox"
                  checked={toggle.checked}
                  onChange={(e) => updatePrefs({ [toggle.key]: e.target.checked })}
                  className="w-4 h-4 accent-navy-900 shrink-0"
                />
              </label>
            ))}

            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-cyber-blue" />
                <p className="text-xs font-extrabold text-navy-900">{t.thresholdLabel}</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'STANDARD', label: t.thresholdStandard },
                  { id: 'STRICT', label: t.thresholdStrict }
                ].map((opt) => {
                  const active = prefs.riskThreshold === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrefs({ riskThreshold: opt.id })}
                      className={`p-3 rounded-xl text-xs font-bold border-2 transition-all text-left ${
                        active
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2.5">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{t.btnOpenProfile}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClearCache}
                className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.btnClearLocal}</span>
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.btnResetPrefs}</span>
              </button>
            </div>
          </div>

          <div className="cyber-card p-5 text-xs text-slate-500 space-y-1">
            <p className="font-bold text-navy-900">Shared Cloud Sync Status</p>
            <p>
              Mode:{' '}
              <span className="font-semibold text-navy-900">
                {isDemoMode ? 'Offline Evaluation Mode' : `Firebase Auth (${profile?.email || 'Connected'})`}
              </span>
            </p>
            <p>Firebase Project: safe-trasactions (Web + Native Java Android)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
