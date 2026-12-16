import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { DashboardMetricsResponse } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  MetricCard,
  PageIntroBanner,
  ProgressBar,
  ResponsiveColumns,
  RiskBadge,
  SectionCard,
  useResponsiveLayout
} from '../components/UiComponents';
import { colors } from '../theme/theme';

export function DashboardScreen({
  apiBaseUrl,
  refreshToken,
  onNavigateTab
}: {
  apiBaseUrl: string;
  refreshToken: number;
  onNavigateTab?: (tab: 'scanner' | 'analyzer' | 'incidents' | 'history' | 'awareness') => void;
}) {
  const [data, setData] = useState<DashboardMetricsResponse>(() => dataSyncService.getLocalDashboardSnapshot());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isDesktop } = useResponsiveLayout();
  const { theme, t } = useAppSettings();

  const loadMetrics = useCallback(async () => {
    setError(null);
    setData(dataSyncService.getLocalDashboardSnapshot());
    try {
      const res = await dataSyncService.loadDashboard(apiBaseUrl);
      setData(res.metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : null);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics, refreshToken]);

  if (loading && !data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading UPI Security Telemetry...</Text>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.critical }]}>Backend Connection Error: {error}</Text>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: theme.accent }]} onPress={loadMetrics}>
          <Text style={styles.primaryBtnText}>Retry Connection</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!data) return null;

  const attackEntries = Object.entries(data.attackBreakdown);
  const maxAttack = Math.max(1, ...attackEntries.map(([, v]) => v));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="SECURITY TELEMETRY"
        title="UPI Threat & Protection Overview"
        subtitle="Real-time scan metrics, protection accuracy benchmarks, and observed cyber threat vectors."
      />

      <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop]}>
        <MetricCard title={t.kpiScans} value={data.summary.totalScans} subtitle={`Avg Risk: ${data.summary.avgScanRisk}/100`} accentColor={theme.accent} tag="SCAN" />
        <MetricCard title={t.kpiThreats} value={data.summary.threatsDetected} subtitle={`${data.summary.totalIncidents} logged incidents`} accentColor={theme.critical} tag="RISK" />
        <MetricCard title={t.kpiProtection} value={`${data.summary.avgProtectionScore}%`} subtitle={`Avg Tx Risk: ${data.summary.avgTxRisk}/100`} accentColor={theme.safe} tag="MFA" />
        <MetricCard title={t.kpiHygiene} value={`${data.summary.hygienePercent}%`} subtitle="Checklist compliance" accentColor={theme.medium} tag="POSTURE" />
      </View>

      {onNavigateTab ? (
        <View style={styles.quickActionRow}>
          {[
            { tab: 'scanner' as const, badge: 'QR', label: 'Scan UPI / Phone / QR', sub: 'Verify links & QR images', color: theme.accent },
            { tab: 'analyzer' as const, badge: 'AI', label: 'Simulate Transaction Risk', sub: 'Assess OTP & MFA posture', color: theme.safe },
            { tab: 'history' as const, badge: 'LOG', label: 'Assessment History', sub: 'Filter & export reports', color: theme.medium },
            { tab: 'incidents' as const, badge: 'SOC', label: 'Report Threat Incident', sub: 'Upload evidence & track', color: theme.high }
          ].map((item) => (
            <TouchableOpacity
              key={item.tab}
              style={[
                styles.quickActionCard,
                { backgroundColor: theme.card, borderColor: theme.border, borderLeftColor: item.color }
              ]}
              onPress={() => onNavigateTab(item.tab)}
            >
              <View style={styles.quickActionTop}>
                <View style={[styles.quickBadge, { backgroundColor: item.color }]}>
                  <Text style={styles.quickBadgeText}>{item.badge}</Text>
                </View>
                <Text style={[styles.quickArrow, { color: theme.textMuted }]}>→</Text>
              </View>
              <Text style={[styles.quickActionTitle, { color: theme.textPrimary }]}>{item.label}</Text>
              <Text style={[styles.quickActionSub, { color: theme.textMuted }]}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <ResponsiveColumns
        left={
          <SectionCard
            title="Protection Mechanism Accuracy Comparison"
            subtitle="Research evaluation: Encryption, Biometric MFA & Secure Gateways vs Unprotected channels"
          >
            {data.protectionComparison.map((item) => (
              <ProgressBar
                key={item.label}
                label={item.label}
                value={item.accuracyScore}
                barColor={item.accuracyScore >= 85 ? theme.safe : item.accuracyScore >= 65 ? theme.medium : theme.critical}
              />
            ))}
          </SectionCard>
        }
        right={
          <SectionCard title="Observed Cyber Threat Vectors" subtitle="Distribution across phishing, fake payment links, VPA spoofing & OTP fraud">
            {attackEntries.map(([name, count]) => (
              <ProgressBar
                key={name}
                label={name}
                value={count}
                max={maxAttack}
                suffix=" incidents"
                barColor={count > 0 ? theme.high : theme.slate}
              />
            ))}
          </SectionCard>
        }
      />

      <SectionCard title="Recent High-Risk Alerts" subtitle="Latest critical & high-risk scans and transaction blocks">
        {data.recentAlerts.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>No high-risk alerts recorded yet.</Text>
        ) : (
          data.recentAlerts.map((alert) => (
            <View key={alert.id} style={[styles.alertRow, { borderBottomColor: theme.border }]}>
              <View style={styles.alertInfo}>
                <Text style={[styles.alertSource, { color: theme.accent }]}>{alert.source}</Text>
                <Text style={[styles.alertLabel, { color: theme.textPrimary }]} numberOfLines={2}>
                  {alert.label}
                </Text>
              </View>
              <RiskBadge level={alert.riskLevel} label={`${alert.riskLevel} (${alert.riskScore})`} />
            </View>
          ))
        )}
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { padding: 24, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 10, color: colors.textSecondary, fontSize: 14 },
  errorText: { color: colors.critical, fontSize: 14, textAlign: 'center', marginBottom: 12 },
  primaryBtn: { backgroundColor: colors.accent, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  heroBanner: {
    backgroundColor: colors.navy,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1
  },
  heroBannerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 26,
    marginBottom: 20,
    gap: 24
  },
  heroInfoDesktop: { flex: 1 },
  heroPillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  heroPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1
  },
  heroEyebrow: { color: '#38BDF8', fontSize: 10, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase' },
  heroSyncText: { fontSize: 10, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '800', lineHeight: 28 },
  heroMetaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 },
  heroMeta: { color: '#CBD5E1', fontSize: 12, fontWeight: '500' },
  heroMetaDot: { color: '#64748B', fontSize: 12 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  heroActionsDesktop: { marginTop: 0, justifyContent: 'flex-end' },
  heroBtn: { backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  heroBtnOutline: { borderWidth: 1 },
  heroBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  kpiGridDesktop: { gap: 16, marginBottom: 18 },
  quickActionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  quickActionCard: {
    flex: 1,
    minWidth: 190,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderLeftWidth: 4
  },
  quickActionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  quickBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  quickBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  quickArrow: { fontSize: 14, fontWeight: '700' },
  quickActionTitle: { fontSize: 13, fontWeight: '800' },
  quickActionSub: { fontSize: 11, marginTop: 3 },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10
  },
  alertInfo: { flex: 1 },
  alertSource: { fontSize: 10, fontWeight: '700', color: colors.accentDark, letterSpacing: 0.5 },
  alertLabel: { fontSize: 13, color: colors.textPrimary, marginTop: 2 },
  emptyText: { color: colors.textMuted, fontSize: 13 }
});
