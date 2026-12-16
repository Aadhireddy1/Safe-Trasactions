import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { ScanRecord, TransactionAssessment } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  MetricCard,
  PageIntroBanner,
  RiskBadge,
  SectionCard,
  useResponsiveLayout
} from '../components/UiComponents';

type UnifiedHistoryItem =
  | {
      id: string;
      kind: 'SCAN';
      subType: string;
      title: string;
      riskScore: number;
      riskLevel: string;
      summary: string;
      reasons: string[];
      createdAt: string;
      storagePath: string;
    }
  | {
      id: string;
      kind: 'TRANSACTION';
      subType: string;
      title: string;
      riskScore: number;
      riskLevel: string;
      summary: string;
      reasons: string[];
      createdAt: string;
      storagePath: string;
    };

function normalizeRiskTier(level: string, score: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (level === 'HIGH' || level === 'CRITICAL' || score >= 65) return 'HIGH';
  if (level === 'MEDIUM' || score >= 30) return 'MEDIUM';
  return 'LOW';
}

function downloadWebFile(filename: string, content: string, mimeType: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildUnifiedItems(scans: ScanRecord[], transactions: TransactionAssessment[]): UnifiedHistoryItem[] {
  const scanItems: UnifiedHistoryItem[] = scans.map((s: ScanRecord) => ({
    id: s.id,
    kind: 'SCAN',
    subType: s.inputType,
    title: s.uploadedMeta?.fileName ? `${s.uploadedMeta.fileName} (${s.input})` : s.input,
    riskScore: s.riskScore,
    riskLevel: normalizeRiskTier(s.riskLevel, s.riskScore),
    summary: s.recommendedAction || `${s.inputType} security inspection`,
    reasons: (s.findings || []).map((f) => f.message),
    createdAt: s.createdAt,
    storagePath: `upi_scans/${s.id}`
  }));

  const txItems: UnifiedHistoryItem[] = transactions.map((tx: TransactionAssessment) => ({
    id: tx.id,
    kind: 'TRANSACTION',
    subType: tx.transactionType,
    title: `${tx.payeeVpa} • Rs ${tx.amount}`,
    riskScore: tx.riskScore,
    riskLevel: normalizeRiskTier(tx.riskLevel, tx.riskScore),
    summary: `Recommendation: ${tx.recommendation.replace(/_/g, ' ')} • Protection ${tx.protectionScore}%`,
    reasons: tx.explanation && tx.explanation.length > 0 ? tx.explanation : tx.flags,
    createdAt: tx.createdAt,
    storagePath: `tx_assessments/${tx.id}`
  }));

  return [...scanItems, ...txItems].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });
}

export function HistoryScreen({
  apiBaseUrl,
  refreshToken
}: {
  apiBaseUrl: string;
  refreshToken: number;
}) {
  const [items, setItems] = useState<UnifiedHistoryItem[]>(() =>
    buildUnifiedItems(
      dataSyncService.getLocalScanHistorySnapshot(),
      dataSyncService.getLocalTransactionHistorySnapshot()
    )
  );
  const [loading, setLoading] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'SCAN' | 'TRANSACTION'>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const { theme } = useAppSettings();
  const { isDesktop } = useResponsiveLayout();

  const loadHistory = useCallback(async () => {
    setItems(
      buildUnifiedItems(
        dataSyncService.getLocalScanHistorySnapshot(),
        dataSyncService.getLocalTransactionHistorySnapshot()
      )
    );
    try {
      const [scans, transactions] = await Promise.all([
        dataSyncService.loadScanHistory(apiBaseUrl),
        dataSyncService.loadTransactionHistory(apiBaseUrl)
      ]);
      setItems(buildUnifiedItems(scans, transactions));
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshToken]);

  const filtered = items.filter((item) => {
    if (sourceFilter !== 'ALL' && item.kind !== sourceFilter) return false;
    if (tierFilter !== 'ALL' && item.riskLevel !== tierFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.subType.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const lowCount = items.filter((i) => i.riskLevel === 'LOW').length;
  const mediumCount = items.filter((i) => i.riskLevel === 'MEDIUM').length;
  const highCount = items.filter((i) => i.riskLevel === 'HIGH').length;

  const handleExportJson = () => {
    const json = JSON.stringify(filtered, null, 2);
    if (Platform.OS === 'web') {
      downloadWebFile('upi-shield-assessments.json', json, 'application/json');
      setExportNote(`Exported ${filtered.length} assessment records to upi-shield-assessments.json.`);
    } else {
      setExportNote(`Prepared ${filtered.length} assessment records in memory (JSON export supported on Web).`);
    }
  };

  const handleExportCsv = () => {
    const header = 'id,kind,subType,title,riskScore,riskLevel,storagePath,createdAt';
    const rows = filtered.map((item) =>
      [
        item.id,
        item.kind,
        item.subType,
        `"${item.title.replace(/"/g, '""')}"`,
        item.riskScore,
        item.riskLevel,
        item.storagePath,
        item.createdAt
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    if (Platform.OS === 'web') {
      downloadWebFile('upi-shield-assessments.csv', csv, 'text/csv');
      setExportNote(`Exported ${filtered.length} assessment records to upi-shield-assessments.csv.`);
    } else {
      setExportNote(`Prepared ${filtered.length} CSV rows (download supported on Web).`);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="ASSESSMENT HISTORY & REPORTS"
        title="Security Assessment Logs"
        subtitle="Review saved URL, QR, UPI ID, phone, and transaction assessments stored across Firebase and local storage."
        rightSlot={
          <View style={styles.exportRow}>
            <TouchableOpacity
              style={[styles.exportBtn, { backgroundColor: theme.accentDark }]}
              onPress={handleExportJson}
            >
              <Text style={styles.exportBtnText}>Export JSON</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exportBtn, { backgroundColor: theme.navy }]}
              onPress={handleExportCsv}
            >
              <Text style={styles.exportBtnText}>Export CSV</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop]}>
        <MetricCard title="Total Assessments" value={items.length} subtitle="Scans + Transactions" accentColor={theme.accent} tag="ALL" />
        <MetricCard title="Low Risk (0–29)" value={lowCount} subtitle="No basic warning" accentColor={theme.safe} tag="LOW" />
        <MetricCard title="Medium Risk (30–64)" value={mediumCount} subtitle="Verify before paying" accentColor={theme.medium} tag="MED" />
        <MetricCard title="High Risk (65–100)" value={highCount} subtitle="Stop & verify" accentColor={theme.critical} tag="HIGH" />
      </View>

      {exportNote ? (
        <View style={[styles.noteBox, { backgroundColor: theme.safeBg, borderColor: theme.safe }]}>
          <Text style={[styles.noteText, { color: theme.safe }]}>{exportNote}</Text>
        </View>
      ) : null}

      <SectionCard
        title={`Assessment Records (${filtered.length})`}
        subtitle="Filter by module source or 3-tier risk classification"
        headerRight={
          <TouchableOpacity
            style={[styles.refreshBtn, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}
            onPress={loadHistory}
          >
            <Text style={[styles.refreshText, { color: theme.textPrimary }]}>Refresh</Text>
          </TouchableOpacity>
        }
      >
        <TextInput
          style={[
            styles.searchInput,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }
          ]}
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Search VPA, URL, phone number, QR filename, or transaction..."
          placeholderTextColor={theme.textMuted}
        />

        <View style={styles.filterGroup}>
          <View style={styles.pillRow}>
            {(['ALL', 'SCAN', 'TRANSACTION'] as const).map((src) => {
              const active = sourceFilter === src;
              return (
                <TouchableOpacity
                  key={src}
                  style={[
                    styles.pill,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                    active && { backgroundColor: theme.navy, borderColor: theme.accent }
                  ]}
                  onPress={() => setSourceFilter(src)}
                >
                  <Text style={[styles.pillText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                    {src === 'ALL' ? 'All Sources' : src === 'SCAN' ? 'URL / UPI / QR Scans' : 'Transactions'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.pillRow}>
            {(['ALL', 'LOW', 'MEDIUM', 'HIGH'] as const).map((tier) => {
              const active = tierFilter === tier;
              return (
                <TouchableOpacity
                  key={tier}
                  style={[
                    styles.pill,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                    active && { backgroundColor: theme.accentDark, borderColor: theme.accentDark }
                  ]}
                  onPress={() => setTierFilter(tier)}
                >
                  <Text style={[styles.pillText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                    {tier === 'ALL' ? 'All Tiers' : tier}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.accent} style={{ marginVertical: 18 }} />
        ) : filtered.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            No assessment records match your current filter.
          </Text>
        ) : (
          filtered.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <TouchableOpacity
                key={`${item.kind}-${item.id}`}
                style={[styles.recordRow, { borderBottomColor: theme.border }]}
                onPress={() => setExpandedId(expanded ? null : item.id)}
              >
                <View style={styles.recordTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.recordTitle, { color: theme.textPrimary }]} numberOfLines={expanded ? undefined : 1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.recordMeta, { color: theme.textMuted }]}>
                      {item.kind} • {item.subType} • Score {item.riskScore}/100 • {item.storagePath}
                    </Text>
                  </View>
                  <RiskBadge level={item.riskLevel} label={`${item.riskLevel} (${item.riskScore})`} />
                </View>

                {expanded ? (
                  <View style={[styles.expandedBox, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
                    <Text style={[styles.summaryText, { color: theme.textPrimary }]}>{item.summary}</Text>
                    {item.reasons.map((reason, idx) => (
                      <Text key={idx} style={[styles.reasonText, { color: theme.textSecondary }]}>
                        • {reason}
                      </Text>
                    ))}
                    <Text style={[styles.timeText, { color: theme.textMuted }]}>
                      Recorded: {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Just now'}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })
        )}
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  contentDesktop: { padding: 24 },
  exportRow: { flexDirection: 'row', gap: 8 },
  exportBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  exportBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  kpiGridDesktop: { gap: 14, marginBottom: 16 },
  noteBox: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 12 },
  noteText: { fontSize: 12, fontWeight: '700' },
  refreshBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  refreshText: { fontSize: 12, fontWeight: '700' },
  searchInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, marginBottom: 10 },
  filterGroup: { gap: 8, marginBottom: 12 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 6 },
  pillText: { fontSize: 11, fontWeight: '700' },
  emptyText: { fontSize: 13, paddingVertical: 16 },
  recordRow: { borderBottomWidth: 1, paddingVertical: 12 },
  recordTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recordTitle: { fontSize: 14, fontWeight: '700' },
  recordMeta: { fontSize: 11, marginTop: 3 },
  expandedBox: { marginTop: 10, borderRadius: 10, borderWidth: 1, padding: 10, gap: 4 },
  summaryText: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  reasonText: { fontSize: 12, lineHeight: 17 },
  timeText: { fontSize: 11, marginTop: 4 }
});
