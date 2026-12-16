import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { ScanRecord, UploadedScanMeta } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { firebaseAuth, syncScanToFirestore, uploadEvidenceFile } from '../services/firebaseService';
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
import { decodeQrFromImageFile } from '../utils/qrDecoder';

const SAMPLE_PRESETS = [
  {
    label: 'Safe UPI ID',
    value: 'freshmart@okicici'
  },
  {
    label: 'Phone Number',
    value: '+91 9840123456'
  },
  {
    label: 'Safe Merchant QR',
    value: 'upi://pay?pa=freshmart@okicici&pn=FreshMart%20Store&am=450&tn=Groceries'
  },
  {
    label: 'Phishing KYC Link',
    value: 'http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm&am=4999'
  },
  {
    label: 'Collect Refund Trap',
    value: 'upi://pay?pa=cashback.help@ybl&pn=Instant%20Refund&am=1999&mode=04&tn=Claim%20Refund%20Urgent'
  }
];

function DetailRow({ label, value }: { label: string; value?: string | number | boolean | null }) {
  const { theme } = useAppSettings();
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.border }]}>
      <Text style={[styles.detailKey, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.detailVal, { color: theme.textPrimary }]} selectable>
        {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
      </Text>
    </View>
  );
}

export function ScannerScreen({
  apiBaseUrl,
  onMutated
}: {
  apiBaseUrl: string;
  onMutated: () => void;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncInfo, setSyncInfo] = useState<{ synced: boolean; message: string; docPath?: string } | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [qrFileInfo, setQrFileInfo] = useState<UploadedScanMeta | null>(null);
  const [isDraggingQr, setIsDraggingQr] = useState(false);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const { isDesktop } = useResponsiveLayout();
  const { theme, t, prefs } = useAppSettings();

  const handleScan = async (overrideInput?: string, uploadedMeta?: UploadedScanMeta) => {
    const target = (overrideInput ?? input).trim();
    if (!target) {
      setError('Enter a UPI ID, phone number, QR payload, payment URL, or upload a QR image.');
      return;
    }
    const metaToSend: UploadedScanMeta = uploadedMeta || { source: 'TEXT_INPUT' };
    if (!uploadedMeta) {
      setQrPreviewUrl(null);
      setQrFileInfo(null);
    }
    setLoading(true);
    setError(null);
    setSyncInfo(null);
    try {
      const { record, firebase } = await dataSyncService.scanUpi(
        apiBaseUrl,
        target,
        metaToSend,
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
      setSyncInfo({
        synced: firebase.syncedToFirebase,
        message: firebase.message,
        docPath: firebase.docPath
      });
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQrFileSelected = async (file: File | null) => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setSyncInfo(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      setQrPreviewUrl(decoded.previewDataUrl);
      const baseMeta: UploadedScanMeta = {
        source: 'QR_IMAGE',
        fileName: decoded.fileName,
        fileSize: decoded.fileSize,
        mimeType: decoded.mimeType,
        dimensions: `${decoded.width} x ${decoded.height}`
      };

      if (firebaseAuth.currentUser && file.size < 5 * 1024 * 1024) {
        const uploaded = await uploadEvidenceFile(file);
        if (uploaded.ok && uploaded.url) {
          baseMeta.storageUrl = uploaded.url;
        }
      }

      setQrFileInfo(baseMeta);

      if (!decoded.ok || !decoded.decodedText) {
        setError(decoded.error || 'Could not decode QR code from image.');
        setLoading(false);
        return;
      }

      setInput(decoded.decodedText);
      const { record, firebase } = await dataSyncService.scanUpi(
        apiBaseUrl,
        decoded.decodedText,
        baseMeta,
        prefs.autoSyncFirebase
      );
      setResult(record);
      setSyncInfo({
        synced: firebase.syncedToFirebase,
        message: firebase.message,
        docPath: firebase.docPath
      });
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'QR decoding failed');
    } finally {
      setLoading(false);
    }
  };

  const handleManualFirestoreSave = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const res = await syncScanToFirestore(result);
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

  const riskPalette = result ? getRiskColors(result.riskLevel, theme) : null;
  const thresholdCutoff = prefs.riskThreshold === 'STRICT' ? 20 : 30;
  const thresholdAlert =
    Boolean(result) && prefs.highlightStrictAlerts && (result?.riskScore ?? 0) >= thresholdCutoff;

  const scannerCard = (
    <SectionCard
      title="UPI ID, Phone Number, Link & QR Code Scanner"
      subtitle="Analyzes UPI VPAs, phone numbers, QR code images, and phishing payment links, and stores records in Firestore"
    >
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.surfaceMuted,
            borderColor: theme.border,
            color: theme.textPrimary
          }
        ]}
        value={input}
        onChangeText={setInput}
        placeholder="Paste UPI ID (name@okicici), phone (+91 9876543210), QR payload (upi://pay?...), or URL"
        placeholderTextColor={theme.textMuted}
        multiline
        autoCapitalize="none"
      />

      {Platform.OS === 'web' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingQr(true);
          }}
          onDragLeave={() => setIsDraggingQr(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingQr(false);
            const dropped = e.dataTransfer?.files?.[0] || null;
            if (dropped) handleQrFileSelected(dropped);
          }}
          style={{
            marginTop: 12,
            padding: 16,
            borderRadius: 14,
            border: `1.5px dashed ${isDraggingQr ? theme.accent : theme.border}`,
            backgroundColor: isDraggingQr ? theme.tabActiveBg : theme.surfaceMuted,
            transition: 'all 150ms ease'
          }}
        >
          <input
            ref={qrInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            onChange={(e) => {
              const selected = e.target.files && e.target.files[0] ? e.target.files[0] : null;
              handleQrFileSelected(selected);
              e.target.value = '';
            }}
            style={{ display: 'none' }}
          />
          <View style={styles.qrHeaderRow}>
            <View style={[styles.qrIconBox, { backgroundColor: theme.tabActiveBg, borderColor: theme.accent }]}>
              <Text style={[styles.qrIconText, { color: theme.accentDark }]}>QR</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.qrUploadTitle, { color: theme.textPrimary }]}>
                Upload or Drop UPI QR Code Image
              </Text>
              <Text style={[styles.qrUploadSub, { color: theme.textMuted }]}>
                Supports PNG, JPG &amp; WEBP • Decodes locally and inspects payee VPA &amp; amount
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.qrChooseBtn, { backgroundColor: theme.accentDark }]}
              onPress={() => qrInputRef.current?.click()}
              disabled={loading}
            >
              <Text style={styles.qrChooseBtnText}>
                {qrFileInfo ? 'Replace QR' : 'Choose QR File'}
              </Text>
            </TouchableOpacity>
          </View>

          {qrPreviewUrl && qrFileInfo ? (
            <View
              style={[
                styles.qrPreviewRow,
                { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, borderRadius: 10, padding: 10 }
              ]}
            >
              <Image source={{ uri: qrPreviewUrl }} style={styles.qrThumb} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.qrMetaTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                  {qrFileInfo.fileName}
                </Text>
                <Text style={[styles.qrMetaText, { color: theme.textSecondary }]}>
                  {qrFileInfo.dimensions} • {Math.max(1, Math.round((qrFileInfo.fileSize || 0) / 1024))} KB •{' '}
                  {qrFileInfo.mimeType || 'image'}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.qrRemoveBtn, { borderColor: theme.border }]}
                onPress={() => {
                  setQrPreviewUrl(null);
                  setQrFileInfo(null);
                }}
              >
                <Text style={[styles.qrRemoveText, { color: theme.textSecondary }]}>Remove</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </div>
      ) : null}

      <View style={styles.presetRow}>
        {SAMPLE_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset.label}
            style={[styles.presetChip, { backgroundColor: theme.tabActiveBg }]}
            onPress={() => {
              setInput(preset.value);
              handleScan(preset.value);
            }}
          >
            <Text style={[styles.presetChipText, { color: theme.accentDark }]}>{preset.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <Text style={[styles.errorText, { color: theme.critical }]}>{error}</Text> : null}

      <View style={styles.actionBtnRow}>
        <TouchableOpacity
          style={[styles.scanBtn, { flex: 1, backgroundColor: theme.navy }]}
          onPress={() => handleScan()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.scanBtnText}>{t.analyzeSecurityRisk}</Text>
          )}
        </TouchableOpacity>
        {input || qrPreviewUrl ? (
          <TouchableOpacity
            style={[styles.clearBtn, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}
            onPress={() => {
              setInput('');
              setQrPreviewUrl(null);
              setQrFileInfo(null);
              setError(null);
            }}
          >
            <Text style={[styles.clearBtnText, { color: theme.textPrimary }]}>Clear</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </SectionCard>
  );

  const uploadedMeta = result?.uploadedMeta || qrFileInfo;

  const resultCard =
    result && riskPalette ? (
      <SectionCard
        title="Scan Assessment & Uploaded Data Details"
        subtitle={`Type: ${result.inputType}${result.parsed?.decodedType ? ` → ${result.parsed.decodedType}` : ''}`}
      >
        <View style={[styles.scoreBanner, { backgroundColor: riskPalette.bg, borderColor: riskPalette.fg }]}>
          <View>
            <Text style={[styles.scoreLabel, { color: theme.textSecondary }]}>Threat Risk Score</Text>
            <Text style={[styles.scoreNumber, { color: riskPalette.fg }]}>{result.riskScore} / 100</Text>
          </View>
          <RiskBadge level={result.riskLevel} />
        </View>

        <RiskMeterBar score={result.riskScore} label="Phishing & Fraud Risk Intensity" />

        {syncInfo ? (
          <View
            style={[
              styles.firestoreBox,
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: syncInfo.synced ? theme.safeBg : theme.mediumBg,
                borderColor: syncInfo.synced ? theme.safe : theme.medium
              }
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionTitle, { color: syncInfo.synced ? theme.safe : theme.medium }]}>
                Firestore Storage ({syncInfo.docPath || `upi_scans/${result.id}`})
              </Text>
              <Text style={[styles.actionText, { color: theme.textPrimary }]}>{syncInfo.message}</Text>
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
          <View style={[styles.actionBox, { backgroundColor: theme.criticalBg, borderLeftColor: theme.critical }]}>
            <Text style={[styles.actionTitle, { color: theme.critical }]}>
              Alert Threshold Triggered ({prefs.riskThreshold}: Score &gt;= {thresholdCutoff})
            </Text>
            <Text style={[styles.actionText, { color: theme.textPrimary }]}>
              This artifact exceeds your configured sensitivity setting. Verify independently before proceeding.
            </Text>
          </View>
        ) : null}

        {result.recommendedAction ? (
          <View
            style={[
              styles.actionBox,
              { backgroundColor: theme.surfaceMuted, borderLeftColor: theme.accent }
            ]}
          >
            <Text style={[styles.actionTitle, { color: theme.textPrimary }]}>Recommended Action</Text>
            <Text style={[styles.actionText, { color: theme.textSecondary }]}>{result.recommendedAction}</Text>
          </View>
        ) : null}

        {result.threatCategories.length > 0 ? (
          <View style={styles.tagsWrap}>
            {result.threatCategories.map((cat) => (
              <View key={cat} style={[styles.threatTag, { backgroundColor: theme.criticalBg }]}>
                <Text style={[styles.threatTagText, { color: theme.critical }]}>{cat}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[styles.metaBox, { borderTopColor: theme.border }]}>
          <Text style={[styles.subHeading, { color: theme.textPrimary }]}>
            Uploaded &amp; Extracted Data Details
          </Text>

          {qrPreviewUrl && uploadedMeta?.source === 'QR_IMAGE' ? (
            <View style={styles.qrResultPreviewWrap}>
              <Image source={{ uri: qrPreviewUrl }} style={styles.qrResultThumb} resizeMode="contain" />
            </View>
          ) : null}

          <DetailRow label="Raw / Decoded Payload" value={result.input} />
          <DetailRow label="Input Classification" value={result.inputType} />
          <DetailRow label="Decoded Content Type" value={result.parsed?.decodedType} />
          <DetailRow label="Uploaded File Name" value={uploadedMeta?.fileName} />
          <DetailRow
            label="Uploaded File Size"
            value={uploadedMeta?.fileSize ? `${Math.round(uploadedMeta.fileSize / 1024)} KB (${uploadedMeta.fileSize} bytes)` : undefined}
          />
          <DetailRow label="Image Dimensions" value={uploadedMeta?.dimensions} />
          <DetailRow label="File MIME Type" value={uploadedMeta?.mimeType} />
          <DetailRow label="Payee VPA (UPI ID)" value={result.parsed?.vpa} />
          <DetailRow label="VPA Username" value={result.parsed?.vpaUser} />
          <DetailRow label="PSP Handle" value={result.parsed?.pspHandle ? `@${result.parsed.pspHandle}` : undefined} />
          <DetailRow label="PSP / Bank Provider" value={result.parsed?.pspProvider} />
          <DetailRow label="Verified NPCI PSP" value={result.parsed?.isKnownPsp} />
          <DetailRow label="Phone-Mapped VPA" value={result.parsed?.isPhoneMappedVpa} />
          <DetailRow label="Payee Name" value={result.parsed?.payeeName} />
          <DetailRow
            label="Amount"
            value={result.parsed?.amount != null ? `${result.parsed.currency || 'INR'} ${result.parsed.amount}` : undefined}
          />
          <DetailRow label="Transaction Note" value={result.parsed?.note} />
          <DetailRow label="UPI Mode" value={result.parsed?.mode} />
          <DetailRow label="Merchant Code (mc)" value={result.parsed?.merchantCode} />
          <DetailRow label="Transaction Ref (tr)" value={result.parsed?.transactionRef} />
          <DetailRow label="Phone Number Input" value={result.parsed?.phoneNumber} />
          <DetailRow label="Normalized Phone" value={result.parsed?.normalizedPhone} />
          <DetailRow label="Country Code" value={result.parsed?.countryCode} />
          <DetailRow label="Phone Classification" value={result.parsed?.numberType} />
          <DetailRow label="UPI Number Eligible" value={result.parsed?.upiNumberEligible} />
          <DetailRow label="URL Protocol" value={result.parsed?.protocol} />
          <DetailRow label="URL Host" value={result.parsed?.host} />
          <DetailRow label="URL Path" value={result.parsed?.path} />
          <DetailRow label="Extracted URL" value={result.parsed?.extractedUrl} />
          <DetailRow label="Analyzed Timestamp" value={result.createdAt} />

          {uploadedMeta?.storageUrl ? (
            <TouchableOpacity
              style={[styles.storageBtn, { backgroundColor: theme.tabActiveBg }]}
              onPress={() => Linking.openURL(uploadedMeta.storageUrl!)}
            >
              <Text style={[styles.storageBtnText, { color: theme.accentDark }]}>
                Open Uploaded QR in Firebase Storage
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={[styles.subHeading, { color: theme.textPrimary, marginTop: 12 }]}>Security Findings</Text>
        {result.findings.map((f, index) => (
          <View key={`${f.code}-${index}`} style={styles.findingRow}>
            <RiskBadge level={f.severity === 'INFO' ? 'LOW' : f.severity} label={f.severity} />
            <Text style={[styles.findingMsg, { color: theme.textSecondary }]}>{f.message}</Text>
          </View>
        ))}
      </SectionCard>
    ) : null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="MULTI-VECTOR THREAT INSPECTION"
        title="UPI ID, Phone Number, QR Image & Payment Link Scanner"
        subtitle="Decodes QR images locally, validates PSP handles and mobile numbers, detects phishing URLs, and saves records to Cloud Firestore."
      />
      {isDesktop && resultCard ? (
        <ResponsiveColumns
          leftFlex={1.05}
          rightFlex={1}
          left={scannerCard}
          right={resultCard}
        />
      ) : (
        <View>
          {scannerCard}
          {resultCard}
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 82,
    textAlignVertical: 'top',
    fontSize: 13,
    color: colors.textPrimary,
    backgroundColor: '#F8FAFC'
  },
  qrHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap'
  },
  qrIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  qrIconText: { fontSize: 12, fontWeight: '900', letterSpacing: 0.6 },
  qrUploadTitle: { fontSize: 13, fontWeight: '800' },
  qrUploadSub: { fontSize: 11, marginTop: 2 },
  qrChooseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9
  },
  qrChooseBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  qrPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12
  },
  qrThumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#FFFFFF'
  },
  qrMetaTitle: { fontSize: 12, fontWeight: '700' },
  qrMetaText: { fontSize: 11, marginTop: 2 },
  qrRemoveBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  qrRemoveText: { fontSize: 11, fontWeight: '700' },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  presetChip: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999
  },
  presetChipText: { color: colors.accentDark, fontSize: 12, fontWeight: '600' },
  errorText: { color: colors.critical, fontSize: 13, marginTop: 8 },
  actionBtnRow: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
  scanBtn: {
    backgroundColor: colors.navy,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center'
  },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  clearBtnText: { fontSize: 13, fontWeight: '700' },
  saveCloudBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  saveCloudBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  historySearchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    marginBottom: 8
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1
  },
  filterChipText: { fontSize: 10, fontWeight: '700' },
  scanBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  scoreBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12
  },
  scoreLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  scoreNumber: { fontSize: 28, fontWeight: '800' },
  firestoreBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12
  },
  actionBox: {
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    marginBottom: 12
  },
  actionTitle: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  actionText: { fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  threatTag: { backgroundColor: colors.criticalBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  threatTagText: { color: colors.critical, fontSize: 11, fontWeight: '700' },
  subHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 6, marginTop: 4 },
  findingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  findingMsg: { flex: 1, fontSize: 13, color: colors.textSecondary },
  metaBox: { marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  qrResultPreviewWrap: { marginBottom: 10, alignItems: 'flex-start' },
  qrResultThumb: {
    width: 120,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#FFFFFF'
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    gap: 12
  },
  detailKey: { fontSize: 12, fontWeight: '600', width: 150 },
  detailVal: { flex: 1, fontSize: 12, fontWeight: '600', textAlign: 'right' },
  storageBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6
  },
  storageBtnText: { fontSize: 11, fontWeight: '700' },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10
  },
  historyLeft: { flex: 1 },
  historyInput: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  historyMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 }
});
