import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useAppSettings } from '../context/AppSettingsContext';
import { colors, getRiskColors } from '../theme/theme';

export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  return {
    width,
    isTablet: width >= 720,
    isDesktop: width >= 960,
    isWide: width >= 1220
  };
}

export function ResponsiveColumns({
  left,
  right,
  leftFlex = 1,
  rightFlex = 1,
  gap = 18
}: {
  left: React.ReactNode;
  right: React.ReactNode;
  leftFlex?: number;
  rightFlex?: number;
  gap?: number;
}) {
  const { isDesktop } = useResponsiveLayout();
  if (!isDesktop) {
    return (
      <View>
        {left}
        {right}
      </View>
    );
  }
  return (
    <View style={[styles.columnsRow, { gap }]}>
      <View style={{ flex: leftFlex, minWidth: 0 }}>{left}</View>
      <View style={{ flex: rightFlex, minWidth: 0 }}>{right}</View>
    </View>
  );
}

export function PageIntroBanner({
  eyebrow,
  title,
  subtitle,
  rightSlot
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}) {
  const { theme } = useAppSettings();
  const { isDesktop } = useResponsiveLayout();
  return (
    <View
      style={[
        styles.introBanner,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderLeftColor: theme.accent
        },
        isDesktop && styles.introBannerDesktop
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.introEyebrow, { color: theme.accent }]}>{eyebrow}</Text>
        <Text style={[styles.introTitle, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={[styles.introSub, { color: theme.textSecondary }]}>{subtitle}</Text>
      </View>
      {rightSlot ? <View style={styles.introRight}>{rightSlot}</View> : null}
    </View>
  );
}

export function RiskMeterBar({
  score,
  label = 'Risk Intensity',
  invertGood = false
}: {
  score: number;
  label?: string;
  invertGood?: boolean;
}) {
  const { theme } = useAppSettings();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  let barColor = theme.safe;
  if (invertGood) {
    barColor = clamped >= 70 ? theme.safe : clamped >= 40 ? theme.medium : theme.critical;
  } else {
    barColor = clamped >= 65 ? theme.critical : clamped >= 30 ? theme.medium : theme.safe;
  }
  return (
    <View style={styles.meterWrap}>
      <View style={styles.meterHeader}>
        <Text style={[styles.meterLabel, { color: theme.textSecondary }]}>{label}</Text>
        <Text style={[styles.meterScore, { color: barColor }]}>{clamped}%</Text>
      </View>
      <View style={[styles.meterTrack, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
        <View style={[styles.meterFill, { width: `${clamped}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

export function RiskBadge({ level, label }: { level: string; label?: string }) {
  const { theme } = useAppSettings();
  const palette = getRiskColors(level, theme);
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderColor: palette.fg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label || level}</Text>
    </View>
  );
}

export function MetricCard({
  title,
  value,
  subtitle,
  accentColor,
  tag
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
  tag?: string;
}) {
  const { theme, prefs } = useAppSettings();
  const resolvedAccent = accentColor || theme.accent;
  return (
    <View
      style={[
        styles.metricCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderTopColor: resolvedAccent,
          padding: prefs.compactMode ? 13 : 17
        }
      ]}
    >
      <View style={styles.metricTopRow}>
        <Text style={[styles.metricTitle, { color: theme.textSecondary }]}>{title}</Text>
        {tag ? (
          <View style={[styles.metricTag, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
            <Text style={[styles.metricTagText, { color: resolvedAccent }]}>{tag}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{value}</Text>
      {subtitle ? <Text style={[styles.metricSub, { color: theme.textMuted }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionCard({
  title,
  subtitle,
  headerRight,
  children
}: {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme, prefs } = useAppSettings();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          padding: prefs.compactMode ? 14 : 20,
          marginBottom: prefs.compactMode ? 12 : 18
        }
      ]}
    >
      <View style={styles.cardHeaderRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.cardTitleWrap}>
            <View style={[styles.cardAccentDot, { backgroundColor: theme.accent }]} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{title}</Text>
          </View>
          {subtitle ? <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>{subtitle}</Text> : null}
        </View>
        {headerRight ? <View style={{ marginLeft: 10 }}>{headerRight}</View> : null}
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

export function ProgressBar({
  label,
  value,
  max = 100,
  barColor,
  suffix = '%'
}: {
  label: string;
  value: number;
  max?: number;
  barColor?: string;
  suffix?: string;
}) {
  const { theme } = useAppSettings();
  const pct = Math.max(0, Math.min(100, Math.round((value / (max || 1)) * 100)));
  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressHeader}>
        <Text style={[styles.progressLabel, { color: theme.textPrimary }]}>{label}</Text>
        <Text style={[styles.progressVal, { color: theme.textSecondary }]}>
          {value}
          {suffix}
        </Text>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: theme.bg }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${pct}%`, backgroundColor: barColor || theme.accent }
          ]}
        />
      </View>
    </View>
  );
}

const webShadow =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)' } as object)
    : {};

const styles = StyleSheet.create({
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start'
  },
  introBanner: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 16,
    marginBottom: 16,
    gap: 10,
    ...webShadow
  },
  introBannerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 18
  },
  introEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  introTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2
  },
  introSub: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 18
  },
  introRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  meterWrap: {
    marginBottom: 12
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5
  },
  meterLabel: {
    fontSize: 11,
    fontWeight: '700'
  },
  meterScore: {
    fontSize: 12,
    fontWeight: '800'
  },
  meterTrack: {
    height: 10,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden'
  },
  meterFill: {
    height: '100%',
    borderRadius: 999
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start'
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4
  },
  metricCard: {
    flex: 1,
    minWidth: 170,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 17,
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: colors.border,
    ...webShadow
  },
  metricTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary
  },
  metricTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1
  },
  metricTagText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  metricValue: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 6
  },
  metricSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
    ...webShadow
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between'
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  cardAccentDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    lineHeight: 17
  },
  cardBody: {
    marginTop: 14
  },
  progressWrap: {
    marginBottom: 12
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8
  },
  progressVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary
  },
  progressTrack: {
    height: 9,
    backgroundColor: colors.bg,
    borderRadius: 999,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 999
  }
});
