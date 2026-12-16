export type ThemeId = 'ocean_light' | 'midnight_dark' | 'cyber_shield' | 'royal_indigo';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  navy: string;
  navyLight: string;
  slate: string;
  accent: string;
  accentDark: string;
  bg: string;
  card: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  safe: string;
  safeBg: string;
  medium: string;
  mediumBg: string;
  high: string;
  highBg: string;
  critical: string;
  criticalBg: string;
  tabActiveBg: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  ocean_light: {
    id: 'ocean_light',
    name: 'Ocean Light',
    description: 'Clean light workspace with deep navy console sidebar',
    isDark: false,
    navy: '#0B132B',
    navyLight: '#1C2541',
    slate: '#3A506B',
    accent: '#0EA5E9',
    accentDark: '#0284C7',
    bg: '#F1F5F9',
    card: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    border: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    safe: '#10B981',
    safeBg: '#ECFDF5',
    medium: '#F59E0B',
    mediumBg: '#FFFBEB',
    high: '#F97316',
    highBg: '#FFF7ED',
    critical: '#EF4444',
    criticalBg: '#FEF2F2',
    tabActiveBg: '#E0F2FE'
  },
  midnight_dark: {
    id: 'midnight_dark',
    name: 'Midnight Dark',
    description: 'High-contrast dark mode for low-light security monitoring',
    isDark: true,
    navy: '#090E1A',
    navyLight: '#151E32',
    slate: '#334155',
    accent: '#38BDF8',
    accentDark: '#0284C7',
    bg: '#0F172A',
    card: '#1E293B',
    surfaceMuted: '#0F172A',
    border: '#334155',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    safe: '#34D399',
    safeBg: '#064E3B',
    medium: '#FBBF24',
    mediumBg: '#451A03',
    high: '#FB923C',
    highBg: '#431407',
    critical: '#F87171',
    criticalBg: '#450A0A',
    tabActiveBg: '#1E3A5F'
  },
  cyber_shield: {
    id: 'cyber_shield',
    name: 'Cyber Shield',
    description: 'SOC-inspired dark emerald & cyan threat telemetry theme',
    isDark: true,
    navy: '#041418',
    navyLight: '#0B252C',
    slate: '#1E4652',
    accent: '#14B8A6',
    accentDark: '#0D9488',
    bg: '#071B20',
    card: '#0E2930',
    surfaceMuted: '#071B20',
    border: '#1E4652',
    textPrimary: '#ECFDF5',
    textSecondary: '#A7F3D0',
    textMuted: '#6EE7B7',
    safe: '#10B981',
    safeBg: '#064E3B',
    medium: '#FBBF24',
    mediumBg: '#451A03',
    high: '#FB923C',
    highBg: '#431407',
    critical: '#F87171',
    criticalBg: '#450A0A',
    tabActiveBg: '#134E4A'
  },
  royal_indigo: {
    id: 'royal_indigo',
    name: 'Royal Indigo',
    description: 'Crisp violet-tinted workspace with deep indigo header',
    isDark: false,
    navy: '#1E1B4B',
    navyLight: '#312E81',
    slate: '#4338CA',
    accent: '#6366F1',
    accentDark: '#4F46E5',
    bg: '#F5F3FF',
    card: '#FFFFFF',
    surfaceMuted: '#FAF5FF',
    border: '#DDD6FE',
    textPrimary: '#1E1B4B',
    textSecondary: '#4C1D95',
    textMuted: '#6D28D9',
    safe: '#10B981',
    safeBg: '#ECFDF5',
    medium: '#F59E0B',
    mediumBg: '#FFFBEB',
    high: '#F97316',
    highBg: '#FFF7ED',
    critical: '#EF4444',
    criticalBg: '#FEF2F2',
    tabActiveBg: '#EDE9FE'
  }
};

export const colors = THEMES.ocean_light;

export function getRiskColors(level: string, palette: ThemePalette = colors) {
  switch (level) {
    case 'CRITICAL':
    case 'HIGH':
      return { fg: palette.critical, bg: palette.criticalBg };
    case 'MEDIUM':
      return { fg: palette.medium, bg: palette.mediumBg };
    default:
      return { fg: palette.safe, bg: palette.safeBg };
  }
}
