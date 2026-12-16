import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { IncidentRecord } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { uploadEvidenceFile } from '../services/firebaseService';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  PageIntroBanner,
  ResponsiveColumns,
  RiskBadge,
  SectionCard,
  useResponsiveLayout
} from '../components/UiComponents';
import { colors, getRiskColors } from '../theme/theme';

const CATEGORIES = [
  'Phishing & Fake Payment Links',
  'OTP Fraud & Unauthorized Access',
  'QR Tampering',
  'Fake Refund / Collect Scam'
];

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH'];
const STATUS_FILTERS = ['ALL', 'REPORTED', 'UNDER_REVIEW', 'VERIFIED_THREAT', 'RESOLVED'];

export function IncidentsScreen({
  apiBaseUrl,
  onMutated
}: {
  apiBaseUrl: string;
  onMutated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [vpaOrUrl, setVpaOrUrl] = useState('');
  const [amountAtRisk, setAmountAtRisk] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('HIGH');

  const [incidents, setIncidents] = useState<IncidentRecord[]>(() => dataSyncService.getLocalIncidentsSnapshot());
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const evidenceInputRef = useRef<HTMLInputElement | null>(null);

  const { isDesktop } = useResponsiveLayout();
  const { theme, t } = useAppSettings();

  const loadIncidents = useCallback(async () => {
    setIncidents(dataSyncService.getLocalIncidentsSnapshot());
    try {
      const items = await dataSyncService.loadIncidents(apiBaseUrl);
      setIncidents(items);
    } catch (_err) {
      // ignore if offline
    } finally {
      setLoadingList(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const filteredIncidents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return incidents.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.vpaOrUrl || '').toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [incidents, statusFilter, searchTerm]);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Incident title and description are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSyncNote(null);
    try {
      let evidenceUrl = '';
      let evidenceName = '';
      if (evidenceFile) {
        const upload = await uploadEvidenceFile(evidenceFile);
        if (!upload.ok) {
          setError(upload.error || 'Evidence upload failed');
          setSubmitting(false);
          return;
        }
        evidenceUrl = upload.url || '';
        evidenceName = upload.fileName || evidenceFile.name;
      }

      const { record, firebase } = await dataSyncService.createIncident(
        apiBaseUrl,
        {
          title,
          category,
          vpaOrUrl,
          amountAtRisk: Number(amountAtRisk) || 0,
          description,
          severity,
          evidenceUrl,
          evidenceName
        },
        (cloud) => {
          setSyncNote(
            evidenceUrl
              ? `${cloud.message} (incidents/${record.id}) • Evidence uploaded`
              : `${cloud.message} (incidents/${record.id})`
          );
        }
      );
      setIncidents((prev) => [record, ...prev.filter((i) => i.id !== record.id)]);
      setTitle('');
      setVpaOrUrl('');
      setAmountAtRisk('');
      setDescription('');
      setEvidenceFile(null);
      setSyncNote(
        evidenceUrl
          ? `${firebase.message} (incidents/${record.id}) • Evidence uploaded`
          : `${firebase.message} (incidents/${record.id})`
      );
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit incident');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusCycle = async (item: IncidentRecord) => {
    const order = ['REPORTED', 'UNDER_REVIEW', 'VERIFIED_THREAT', 'RESOLVED'];
    const next = order[(order.indexOf(item.status) + 1) % order.length];
    try {
      const firebase = await dataSyncService.updateIncidentStatus(apiBaseUrl, item.id, next);
      setSyncNote(`${item.id} → ${next} • ${firebase.message}`);
      await loadIncidents();
      onMutated();
    } catch (_err) {
      // ignore
    }
  };

  const reportCard = (
    <SectionCard
      title="Report UPI Cyber Threat Incident"
      subtitle="Log phishing links, OTP scams, fake collect requests, or tampered QR codes for threat intelligence"
    >
      <Text style={[styles.label, { color: theme.textSecondary }]}>Incident Title</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
        value={title}
        onChangeText={setTitle}
        placeholder="e.g., Fake KYC SMS demanding UPI PIN"
        placeholderTextColor={theme.textMuted}
      />

      <Text style={[styles.label, { color: theme.textSecondary }]}>Attack Category</Text>
      <View style={styles.pillRow}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.pill,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              category === cat && { backgroundColor: theme.navy, borderColor: theme.accent }
            ]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.pillText, { color: theme.textSecondary }, category === cat && styles.pillTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.rowInputs}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Suspect VPA / URL</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
            value={vpaOrUrl}
            onChangeText={setVpaOrUrl}
            autoCapitalize="none"
            placeholder="fraud@paytmm"
            placeholderTextColor={theme.textMuted}
          />
        </View>
        <View style={{ width: 130 }}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Amount (Rs)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
            value={amountAtRisk}
            onChangeText={setAmountAtRisk}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={theme.textMuted}
          />
        </View>
      </View>

      <Text style={[styles.label, { color: theme.textSecondary }]}>Severity</Text>
      <View style={styles.pillRow}>
        {SEVERITIES.map((sev) => (
          <TouchableOpacity
            key={sev}
            style={[
              styles.pill,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              severity === sev && { backgroundColor: theme.navy, borderColor: theme.accent }
            ]}
            onPress={() => setSeverity(sev)}
          >
            <Text style={[styles.pillText, { color: theme.textSecondary }, severity === sev && styles.pillTextActive]}>{sev}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.label, { color: theme.textSecondary }]}>Incident Details</Text>
      <TextInput
        style={[
          styles.input,
          styles.textArea,
          { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }
        ]}
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="Describe what happened (message text, caller claims, link behavior)..."
        placeholderTextColor={theme.textMuted}
      />

      {Platform.OS === 'web' ? (
        <View
          style={[
            styles.evidenceBox,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border, borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, padding: 12 }
          ]}
        >
          <input
            ref={evidenceInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => {
              const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
              setEvidenceFile(file);
              e.target.value = '';
            }}
            style={{ display: 'none' }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textPrimary, marginTop: 0 }]}>
                Evidence Screenshot or PDF (Optional)
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                {evidenceFile
                  ? `Attached: ${evidenceFile.name} (${Math.max(1, Math.round(evidenceFile.size / 1024))} KB)`
                  : 'Uploaded securely to Firebase Cloud Storage (max 5 MB)'}
              </Text>
            </View>
            <TouchableOpacity
              style={{ backgroundColor: theme.accentDark, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}
              onPress={() => evidenceInputRef.current?.click()}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                {evidenceFile ? 'Replace File' : 'Attach File'}
              </Text>
            </TouchableOpacity>
            {evidenceFile ? (
              <TouchableOpacity
                style={{ borderWidth: 1, borderColor: theme.border, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 }}
                onPress={() => setEvidenceFile(null)}
              >
                <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '700' }}>Remove</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      {error ? <Text style={[styles.errorText, { color: theme.critical }]}>{error}</Text> : null}

      <TouchableOpacity style={[styles.submitBtn, { backgroundColor: theme.navy }]} onPress={handleSubmit} disabled={submitting}>
        {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>{t.submitIncidentReport}</Text>}
      </TouchableOpacity>
    </SectionCard>
  );

  const feedCard = (
    <SectionCard
      title={`Threat Incident Feed (${filteredIncidents.length})`}
      subtitle={`Click status chip on any incident to advance review stage${syncNote ? ` • ${syncNote}` : ''}`}
    >
      <TextInput
        style={[
          styles.searchInput,
          { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }
        ]}
        value={searchTerm}
        onChangeText={setSearchTerm}
        placeholder="Search incidents by title, VPA, category..."
        placeholderTextColor={theme.textMuted}
      />

      <View style={[styles.pillRow, { marginBottom: 10 }]}>
        {STATUS_FILTERS.map((st) => (
          <TouchableOpacity
            key={st}
            style={[
              styles.pill,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              statusFilter === st && { backgroundColor: theme.accentDark, borderColor: theme.accent }
            ]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.pillText, { color: theme.textSecondary }, statusFilter === st && styles.pillTextActive]}>
              {st.replace(/_/g, ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loadingList && incidents.length === 0 ? (
        <ActivityIndicator color={theme.accent} style={{ marginVertical: 16 }} />
      ) : filteredIncidents.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>No incidents match the current filter.</Text>
      ) : (
        filteredIncidents.map((item) => {
          const sevColors = getRiskColors(item.severity, theme);
          return (
          <View
            key={item.id}
            style={[
              styles.incidentCard,
              {
                borderColor: theme.border,
                borderLeftColor: sevColors.fg,
                backgroundColor: theme.surfaceMuted
              }
            ]}
          >
            <View style={styles.incHeader}>
              <Text style={[styles.incTitle, { color: theme.textPrimary }]}>{item.title}</Text>
              <RiskBadge level={item.severity} />
            </View>
            <Text style={[styles.incMeta, { color: theme.accent }]}>
              {item.category} {item.vpaOrUrl ? `| ${item.vpaOrUrl}` : ''}{' '}
              {item.amountAtRisk > 0 ? `| Rs ${item.amountAtRisk}` : ''}
            </Text>
            <Text style={[styles.incDesc, { color: theme.textSecondary }]}>{item.description}</Text>
            {item.evidenceUrl ? (
              <TouchableOpacity
                style={[styles.evidenceLinkBtn, { backgroundColor: theme.tabActiveBg }]}
                onPress={() => Linking.openURL(item.evidenceUrl!)}
              >
                <Text style={[styles.evidenceLinkText, { color: theme.accentDark }]}>
                  Evidence: {item.evidenceName || 'View Attachment'}
                </Text>
              </TouchableOpacity>
            ) : null}
            <View style={styles.incFooterRow}>
              <TouchableOpacity
                style={[styles.statusBtn, { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }]}
                onPress={() => handleStatusCycle(item)}
              >
                <Text style={[styles.statusBtnText, { color: theme.textPrimary }]}>Status: {item.status} (Click to update)</Text>
              </TouchableOpacity>
              <Text style={[styles.incTime, { color: theme.textMuted }]}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
          );
        })
      )}
    </SectionCard>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="THREAT INTELLIGENCE & SOC WORKFLOW"
        title="UPI Cyber Threat Incident Tracker"
        subtitle="Log phishing scams, tampered QR codes, and OTP fraud with Cloud Storage evidence attachments and status tracking."
        rightSlot={
          <RiskBadge level="HIGH" label={`${incidents.length} Total Reports`} />
        }
      />
      <ResponsiveColumns leftFlex={1} rightFlex={1.15} left={reportCard} right={feedCard} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { padding: 24, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: '#F8FAFC',
    color: colors.textPrimary
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 10
  },
  textArea: { minHeight: 76, textAlignVertical: 'top' },
  rowInputs: { flexDirection: 'row', gap: 10 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC'
  },
  pillText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  pillTextActive: { color: '#fff' },
  errorText: { color: colors.critical, fontSize: 13, marginTop: 8 },
  emptyText: { fontSize: 13, paddingVertical: 12 },
  submitBtn: { backgroundColor: colors.navy, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  incidentCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderLeftWidth: 4,
    marginBottom: 10
  },
  incHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  incTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  incMeta: { fontSize: 11, color: colors.accentDark, marginTop: 3, fontWeight: '600' },
  incDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 5 },
  incFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  incTime: { fontSize: 11 },
  statusBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6
  },
  statusBtnText: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  evidenceBox: { marginTop: 6, marginBottom: 4 },
  evidenceSelected: { fontSize: 11, color: colors.accentDark, marginTop: 4, fontWeight: '600' },
  evidenceLinkBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6
  },
  evidenceLinkText: { fontSize: 11, fontWeight: '700', color: colors.accentDark }
});
