import React, { useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  UserCog
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, THEMES } from '../utils/i18n';
import { clearLocalAssessmentsSnapshot } from '../services/assessmentService';

function PreferenceSwitchRow({ title, description, checked, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full text-left rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 flex items-center justify-between gap-4 transition-colors hover:border-sky-300"
    >
      <div className="min-w-0">
        <p className="text-sm font-extrabold text-navy-900">{title}</p>
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-sky-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsPage({ onNavigate }) {
  const { user, profile } = useAuth();
  const { prefs, theme, t, setThemeId, setLanguage, updatePrefs, resetPrefs } = useSettings();
  const [statusMsg, setStatusMsg] = useState('');

  const activePillStyle = {
    backgroundColor: theme.isDark ? theme.accent : theme.navy,
    color: theme.isDark ? '#060B19' : '#FFFFFF',
    borderColor: theme.isDark ? theme.accent : theme.navy
  };

  const notify = (msg) => {
    setStatusMsg(msg);
  };

  const handleClearOffline = () => {
    clearLocalAssessmentsSnapshot(user?.uid || profile?.uid);
    notify('Local offline assessment cache cleared.');
  };

  const handleResetAll = () => {
    resetPrefs();
    notify('All theme, language, and alert preferences restored to defaults.');
  };

  const thresholdOptions = [
    { value: 'STANDARD', label: t.thresholdStandard },
    { value: 'STRICT', label: t.thresholdStrict }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Workspace Hero Header matching Android Settings banner */}
      <div
        className="rounded-2xl p-6 text-white shadow-sm border border-white/10"
        style={{ backgroundColor: theme.navy }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-extrabold tracking-widest uppercase text-teal-400">
            {t.settingsBannerEyebrow}
          </p>
          <span className="inline-flex items-center rounded-full border border-sky-400/40 bg-slate-900/45 px-3 py-1 text-[11px] font-extrabold tracking-wide text-sky-300">
            {theme.name.toUpperCase()} • {prefs.language.toUpperCase()}
          </span>
        </div>
        <h2 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white">
          {t.settingsBannerTitle}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
          {t.settingsBannerSub}
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Appearance & Color Theme */}
      <section className="cyber-card rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4 text-cyber-blue" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-navy-900">{t.settingsThemeTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.settingsThemeSub}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.values(THEMES).map((th) => {
            const active = prefs.themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setThemeId(th.id);
                  notify(`Theme changed to ${th.name}.`);
                }}
                style={active ? activePillStyle : undefined}
                className={`flex items-center justify-center gap-2.5 rounded-full border px-5 py-3 text-xs sm:text-sm font-extrabold tracking-wide transition-all ${
                  active
                    ? 'shadow-sm'
                    : 'bg-white border-slate-200 text-navy-900 hover:border-sky-400'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                  style={{ backgroundColor: th.accent }}
                />
                <span>{th.name}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500">{theme.description}</p>
      </section>

      {/* Language Preference */}
      <section className="cyber-card rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-cyber-blue" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-navy-900">{t.settingsLangTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.settingsLangSub}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGUAGES.map((lang) => {
            const active = prefs.language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setLanguage(lang.code);
                  notify(`Language switched to ${lang.name}.`);
                }}
                style={active ? activePillStyle : undefined}
                className={`flex items-center justify-center gap-2 rounded-full border px-5 py-3 text-xs sm:text-sm font-extrabold transition-all ${
                  active
                    ? 'shadow-sm'
                    : 'bg-white border-slate-200 text-navy-900 hover:border-sky-400'
                }`}
              >
                <span>
                  {lang.nativeName} ({lang.code === 'en' ? 'Default' : lang.name})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Security & Alert Preferences */}
      <section className="cyber-card rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-cyber-blue" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-navy-900">{t.settingsSecurityTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.settingsSecuritySub}</p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <PreferenceSwitchRow
            title={t.compactLabel}
            description={t.compactSub}
            checked={Boolean(prefs.compactMode)}
            onToggle={() => updatePrefs({ compactMode: !prefs.compactMode })}
          />
          <PreferenceSwitchRow
            title={t.autoSyncLabel}
            description={t.autoSyncSub}
            checked={Boolean(prefs.autoSyncFirebase)}
            onToggle={() => updatePrefs({ autoSyncFirebase: !prefs.autoSyncFirebase })}
          />
          <PreferenceSwitchRow
            title={t.strictAlertsLabel}
            description={t.strictAlertsSub}
            checked={Boolean(prefs.highlightStrictAlerts)}
            onToggle={() => updatePrefs({ highlightStrictAlerts: !prefs.highlightStrictAlerts })}
          />
        </div>

        <div className="mt-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
            {t.thresholdLabel}
          </p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {thresholdOptions.map((opt) => {
              const active = prefs.riskThreshold === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updatePrefs({ riskThreshold: opt.value })}
                  style={active ? activePillStyle : undefined}
                  className={`rounded-full border px-5 py-3 text-xs sm:text-sm font-extrabold transition-all ${
                    active
                      ? 'shadow-sm'
                      : 'bg-white border-slate-200 text-navy-900 hover:border-sky-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="my-6 border-t border-slate-200" />

        <div className="space-y-3">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              style={activePillStyle}
              className="w-full rounded-2xl px-5 py-3.5 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-opacity hover:opacity-95"
            >
              <UserCog className="w-4 h-4" />
              <span>{t.btnOpenProfile}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClearOffline}
            className="w-full rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 px-5 py-3.5 text-xs sm:text-sm font-extrabold text-slate-700 flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.btnClearLocal}</span>
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="w-full rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-5 py-3.5 text-xs sm:text-sm font-extrabold text-rose-700 flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.btnResetPrefs}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
