import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { TransactionAssessment } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { syncAssessmentToFirestore } from '../services/firebaseService';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  PageIntroBanner,
  ResponsiveColumns,
  RiskBadge,
  RiskMeterBar,
  SectionCard,
  useResponsiveLayout
} from '../components/UiComponents';
import { colors, getRiskColors } from '../theme/theme';

const TX_TYPES = ['QR_SCAN', 'DIRECT_VPA', 'COLLECT_REQUEST', 'PAYMENT_LINK'];
const PAYEE_TRUST = ['VERIFIED_MERCHANT', 'TRUSTED_CONTACT', 'NEW_UNKNOWN'];
const NETWORKS = ['CELLULAR', 'HOME_WIFI', 'VPN_PROXY', 'PUBLIC_WIFI'];
const AUTH_METHODS = ['BIOMETRIC_MFA', 'UPI_PIN_ONLY', 'NO_MFA'];

function OptionPills({
  label,
  options,
  selected,
  onSelect
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (val: string) => void;
}) {
  const { theme } = useAppSettings();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{label}</Text>
      <View style={styles.pillRow}>
        {options.map((opt) => {
          const active = opt === selected;
          return (
            <TouchableOpacity
              key={opt}
              style={[
                styles.pill,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                active && { backgroundColor: theme.navy, borderColor: theme.accent }
              ]}
              onPress={() => onSelect(opt)}
            >
              <Text style={[styles.pillText, { color: theme.textSecondary }, active && styles.pillTextActive]}>
                {opt.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange
}: {
  label: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  const { theme } = useAppSettings();
  return (
    <View style={[styles.toggleRow, { borderBottomColor: theme.border }]}>
      <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#CBD5E1', true: '#FCA5A5' }}
        thumbColor={value ? theme.critical : '#F8FAFC'}
      />
    </View>
  );
}

export function TxAnalyzerScreen({
  apiBaseUrl,
  onMutated
}: {
  apiBaseUrl: string;
  onMutated: () => void;
}) {
  const [payeeVpa, setPayeeVpa] = useState('');
  const [amount, setAmount] = useState('');
  const [baselineAvgAmount, setBaselineAvgAmount] = useState('');
  const [transactionType, setTransactionType] = useState('QR_SCAN');
  const [payeeTrust, setPayeeTrust] = useState('VERIFIED_MERCHANT');
  const [networkType, setNetworkType] = useState('CELLULAR');
  const [authMethod, setAuthMethod] = useState('BIOMETRIC_MFA');
  const [otpRequested, setOtpRequested] = useState(false);
  const [urgencyPressure, setUrgencyPressure] = useState(false);
  const [screenShareActive, setScreenShareActive] = useState(false);
  const [rootedDevice, setRootedDevice] = useState(false);

  const [result, setResult] = useState<TransactionAssessment | null>(null);
  const [history, setHistory] = useState<TransactionAssessment[]>(() =>
    dataSyncService.getLocalTransactionHistorySnapshot()
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncInfo, setSyncInfo] = useState<{ synced: boolean; message: string; docPath?: string } | null>(null);

  const { isDesktop } = useResponsiveLayout();
  const { theme, t, prefs } = useAppSettings();

  const loadHistory = useCallback(async () => {
    try {
      const items = await dataSyncService.loadTransactionHistory(apiBaseUrl);
      setHistory(items);
    } catch (_err) {
      // ignore if offline
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const applyFraudPreset = () => {
    setPayeeVpa('kyc.support@paytmm');
    setAmount('24500');
    setBaselineAvgAmount('1500');
    setTransactionType('COLLECT_REQUEST');
    setPayeeTrust('NEW_UNKNOWN');
    setNetworkType('PUBLIC_WIFI');
    setAuthMethod('UPI_PIN_ONLY');
    setOtpRequested(true);
    setUrgencyPressure(true);
    setScreenShareActive(true);
    setRootedDevice(false);
  };

  const applySafePreset = () => {
    setPayeeVpa('campus.canteen@oksbi');
    setAmount('180');
    setBaselineAvgAmount('1000');
    setTransactionType('QR_SCAN');
    setPayeeTrust('VERIFIED_MERCHANT');
    setNetworkType('CELLULAR');
    setAuthMethod('BIOMETRIC_MFA');
    setOtpRequested(false);
    setUrgencyPressure(false);
    setScreenShareActive(false);
    setRootedDevice(false);
  };

  const handleAssess = async () => {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive transaction amount.');
      return;
    }
    setLoading(true);
    setError(null);
    setSyncInfo(null);
    try {
      const { record, firebase } = await dataSyncService.assessTransaction(
        apiBaseUrl,
        {
          payeeVpa: payeeVpa.trim(),
          amount: parsedAmount,
          baselineAvgAmount: Number(baselineAvgAmount) || 1500,
          transactionType,
          payeeTrust,
          networkType,
          authMethod,
          otpRequested,
          urgencyPressure,
          screenShareActive,
          rootedDevice
        },
        prefs.autoSyncFirebase,
        (cloud) => {
          setSyncInfo({
            synced: cloud.syncedToFirebase,
            message: cloud.message,
            docPath: cloud.docPath
          });
        }
      );
      setResult(record);
      setHistory((prev) => [record, ...prev.filter((h) => h.id !== record.id)].slice(0, 100));
      setSyncInfo({
        synced: firebase.syncedToFirebase,
        message: firebase.message,
        docPath: firebase.docPath
      });
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assessment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleManualFirestoreSave = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const res = await syncAssessmentToFirestore(result);
      setSyncInfo({
        synced: res.ok,
        docPath: res.docPath,
        message: res.ok
          ? `Stored in Firestore (${res.docPath})`
          : res.error || 'Firestore sync failed'
      });
    } finally {
      setLoading(false);
    }
  };

  const palette = result ? getRiskColors(result.riskLevel, theme) : null;
  const thresholdCutoff = prefs.riskThreshold === 'STRICT' ? 20 : 30;
  const thresholdAlert =
    Boolean(result) && prefs.highlightStrictAlerts && (result?.riskScore ?? 0) >= thresholdCutoff;

  const formCard = (
    <SectionCard
      title="Transaction Risk & AI Fraud Detection Simulator"
      subtitle="Evaluates behavioral anomalies, encryption/MFA posture, OTP fraud indicators & remote-access risk"
    >
      <View style={styles.presetRow}>
        <TouchableOpacity
          style={[styles.safePreset, { backgroundColor: theme.safeBg, borderColor: theme.safe }]}
          onPress={applySafePreset}
        >
          <Text style={[styles.safePresetText, { color: theme.safe }]}>Load Safe Scenario</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.fraudPreset, { backgroundColor: theme.criticalBg, borderColor: theme.critical }]}
          onPress={applyFraudPreset}
        >
          <Text style={[styles.fraudPresetText, { color: theme.critical }]}>Simulate OTP/Phishing Attack</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Payee VPA or UPI Phone Number</Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
          value={payeeVpa}
          onChangeText={setPayeeVpa}
          autoCapitalize="none"
          placeholder="payee@okicici or +91 9840123456"
          placeholderTextColor={theme.textMuted}
        />
      </View>

      <View style={styles.rowInputs}>
        <View style={[styles.fieldGroup, { flex: 1 }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Amount (Rs)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="Enter amount (INR)"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
          />
        </View>
        <View style={[styles.fieldGroup, { flex: 1 }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Baseline Avg (Rs)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
            value={baselineAvgAmount}
            onChangeText={setBaselineAvgAmount}
            placeholder="Enter baseline avg"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
          />
        </View>
      </View>

      <OptionPills label="Transaction Channel" options={TX_TYPES} selected={transactionType} onSelect={setTransactionType} />
      <OptionPills label="Payee Trust Level" options={PAYEE_TRUST} selected={payeeTrust} onSelect={setPayeeTrust} />
      <OptionPills label="Network Environment" options={NETWORKS} selected={networkType} onSelect={setNetworkType} />
      <OptionPills label="Authentication / MFA" options={AUTH_METHODS} selected={authMethod} onSelect={setAuthMethod} />

      <Text style={[styles.subHeading, { color: theme.textPrimary }]}>Cyber Threat & Behavioral Signals</Text>
      <ToggleRow label="Caller/Sender requested OTP or PIN" value={otpRequested} onValueChange={setOtpRequested} />
      <ToggleRow label="Urgency or account suspension threat" value={urgencyPressure} onValueChange={setUrgencyPressure} />
      <ToggleRow label="Screen-sharing / AnyDesk active" value={screenShareActive} onValueChange={setScreenShareActive} />
      <ToggleRow label="Rooted / Jailbroken device" value={rootedDevice} onValueChange={setRootedDevice} />

      {error ? <Text style={[styles.errorText, { color: theme.critical }]}>{error}</Text> : null}

      <TouchableOpacity style={[styles.submitBtn, { backgroundColor: theme.accentDark }]} onPress={handleAssess} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>{t.runFraudAssessment}</Text>}
      </TouchableOpacity>
    </SectionCard>
  );

  const verdictCard =
    result && palette ? (
      <SectionCard
        title="AI Risk Engine Verdict"
        subtitle={`Recommendation: ${result.recommendation.replace(/_/g, ' ')}`}
      >
        <View style={[styles.verdictBox, { backgroundColor: palette.bg, borderColor: palette.fg }]}>
          <View>
            <Text style={[styles.verdictLabel, { color: theme.textSecondary }]}>Fraud Risk Score</Text>
            <Text style={[styles.verdictNum, { color: palette.fg }]}>{result.riskScore} / 100</Text>
          </View>
          <View>
            <Text style={[styles.verdictLabel, { color: theme.textSecondary }]}>Protection Index</Text>
            <Text style={[styles.verdictNum, { color: theme.textPrimary }]}>{result.protectionScore}%</Text>
          </View>
          <RiskBadge level={result.riskLevel} />
        </View>

        <RiskMeterBar score={result.riskScore} label="Transaction Fraud Risk" />
        <RiskMeterBar score={result.protectionScore} label="Encryption & MFA Protection Index" invertGood />

        {syncInfo ? (
          <View
            style={[
              styles.syncBox,
              {
                backgroundColor: syncInfo.synced ? theme.safeBg : theme.mediumBg,
                borderColor: syncInfo.synced ? theme.safe : theme.medium
              }
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.syncTitle, { color: syncInfo.synced ? theme.safe : theme.medium }]}>
                Firestore ({syncInfo.docPath || `tx_assessments/${result.id}`})
              </Text>
              <Text style={[styles.syncText, { color: theme.textPrimary }]}>{syncInfo.message}</Text>
            </View>
            {!syncInfo.synced ? (
              <TouchableOpacity
                style={[styles.saveCloudBtn, { backgroundColor: theme.navy }]}
                onPress={handleManualFirestoreSave}
              >
                <Text style={styles.saveCloudBtnText}>Save Now</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {thresholdAlert ? (
          <View style={[styles.thresholdBox, { backgroundColor: theme.criticalBg, borderLeftColor: theme.critical }]}>
            <Text style={[styles.thresholdTitle, { color: theme.critical }]}>
              Alert Threshold Triggered ({prefs.riskThreshold}: Score &gt;= {thresholdCutoff})
            </Text>
            <Text style={[styles.explainText, { color: theme.textPrimary, marginBottom: 0 }]}>
              Hold payment and verify beneficiary out-of-band before authorizing.
            </Text>
          </View>
        ) : null}

        {result.flags.length > 0 ? (
          <View style={styles.flagsWrap}>
            {result.flags.map((flag) => (
              <View key={flag} style={[styles.flagChip, { backgroundColor: theme.highBg }]}>
                <Text style={[styles.flagText, { color: theme.high }]}>{flag}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={[styles.subHeading, { color: theme.textPrimary }]}>Transaction Context</Text>
        <View style={[styles.contextGrid, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.contextItem, { color: theme.textSecondary }]}>
            Payee: <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{result.payeeVpa}</Text>
          </Text>
          <Text style={[styles.contextItem, { color: theme.textSecondary }]}>
            Amount: <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>Rs {result.amount}</Text> (Baseline Rs {result.baselineAvgAmount})
          </Text>
          <Text style={[styles.contextItem, { color: theme.textSecondary }]}>
            Channel / Trust: <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{result.transactionType} • {result.payeeTrust}</Text>
          </Text>
          <Text style={[styles.contextItem, { color: theme.textSecondary }]}>
            Network / Auth: <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{result.networkType} • {result.authMethod}</Text>
          </Text>
        </View>

        <Text style={[styles.subHeading, { color: theme.textPrimary }]}>Explainability & Security Guidance</Text>
        {(result.explanation || []).map((line, idx) => (
          <Text key={idx} style={[styles.explainText, { color: theme.textSecondary }]}>
            • {line}
          </Text>
        ))}
      </SectionCard>
    ) : isDesktop ? (
      <SectionCard
        title="AI Risk Engine Verdict"
        subtitle="Configure parameters, load a scenario, or click any audit record below"
      >
        <Text style={[styles.emptyGuide, { color: theme.textMuted }]}>
          Weighted risk score, protection posture index, triggered threat flags, and explainability notes will appear here.
        </Text>
      </SectionCard>
    ) : null;

  const historyCard = (
    <SectionCard title="Recent Transaction Assessments" subtitle="Click any entry to inspect its full risk verdict">
      {history.slice(0, 8).map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[styles.histRow, { borderBottomColor: theme.border }]}
          onPress={() => {
            setResult(item);
            setSyncInfo({
              synced: true,
              docPath: `tx_assessments/${item.id}`,
              message: `Loaded assessment (${new Date(item.createdAt).toLocaleString()})`
            });
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.histTitle, { color: theme.textPrimary }]}>
              {item.payeeVpa} — Rs {item.amount}
            </Text>
            <Text style={[styles.histSub, { color: theme.textMuted }]}>
              {item.recommendation.replace(/_/g, ' ')} | Protection {item.protectionScore}%
            </Text>
          </View>
          <RiskBadge level={item.riskLevel} label={`${item.riskScore}`} />
        </TouchableOpacity>
      ))}
    </SectionCard>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="BEHAVIORAL & MFA RISK ENGINE"
        title="Weighted Transaction Fraud & Protection Simulator"
        subtitle="Scores amount anomalies, payee trust, public Wi-Fi exposure, biometric MFA, OTP fraud indicators, and screen-share threats."
        rightSlot={
          <RiskBadge level="LOW" label={`${history.length} Assessments`} />
        }
      />
      {isDesktop ? (
        <ResponsiveColumns
          leftFlex={1.1}
          rightFlex={1}
          left={formCard}
          right={
            <View>
              {verdictCard}
              {historyCard}
            </View>
          }
        />
      ) : (
        <View>
          {formCard}
          {verdictCard}
          {historyCard}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { padding: 24, paddingBottom: 40 },
  emptyGuide: { fontSize: 13, color: colors.textMuted, lineHeight: 20 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  safePreset: { backgroundColor: colors.safeBg, borderWidth: 1, borderColor: colors.safe, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  safePresetText: { color: colors.safe, fontWeight: '700', fontSize: 12 },
  fraudPreset: { backgroundColor: colors.criticalBg, borderWidth: 1, borderColor: colors.critical, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  fraudPresetText: { color: colors.critical, fontWeight: '700', fontSize: 12 },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
    color: colors.textPrimary
  },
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
  pillTextActive: { color: '#FFFFFF' },
  subHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginTop: 8, marginBottom: 6 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  toggleLabel: { fontSize: 13, color: colors.textPrimary, flex: 1, paddingRight: 8 },
  errorText: { color: colors.critical, fontSize: 13, marginTop: 8 },
  submitBtn: { backgroundColor: colors.accentDark, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  verdictBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10
  },
  verdictLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  verdictNum: { fontSize: 22, fontWeight: '800' },
  syncBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10
  },
  syncTitle: { fontSize: 11, fontWeight: '700' },
  syncText: { fontSize: 12, marginTop: 2 },
  saveCloudBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  saveCloudBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  thresholdBox: {
    padding: 10,
    borderRadius: 10,
    borderLeftWidth: 4,
    marginBottom: 10
  },
  thresholdTitle: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  flagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  flagChip: { backgroundColor: colors.highBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  flagText: { fontSize: 11, fontWeight: '700', color: colors.high },
  contextGrid: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 4,
    marginBottom: 8
  },
  contextItem: { fontSize: 12 },
  explainText: { fontSize: 13, color: colors.textSecondary, marginBottom: 4 },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10
  },
  histTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  histSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 }
});
