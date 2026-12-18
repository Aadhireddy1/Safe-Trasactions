import React, { useState } from 'react';
import { Link2, Upload, Loader2, ShieldAlert, CheckCircle2, AlertTriangle, FileUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { runUrlSecurityScan } from '../services/assessmentService';
import { decodeQrImageFile } from '../utils/qrDecoder';
import { RiskBadge } from '../components/RiskBadge';

const PRESETS = [
  { label: 'Safe Merchant UPI', value: 'upi://pay?pa=freshmart@okicici&pn=FreshMart&am=450&tn=Groceries' },
  { label: 'Phishing HTTP Link', value: 'http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm&am=4999' },
  { label: 'Embedded Creds + Brand', value: 'https://user:pass@secure.verify.paytm-help.example.com/login' }
];

export function UrlScannerPage() {
  const [input, setInput] = useState('');
  const [notes, setNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [qrPreview, setQrPreview] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const { user, profile, isDemoMode } = useAuth();
  const { prefs } = useSettings();

  const handleScan = async (override) => {
    const target = (override ?? input).trim();
    if (!target) {
      setError('Enter a payment URL, UPI URI, or VPA to inspect.');
      return;
    }

    setScanning(true);
    setError('');
    try {
      const record = await runUrlSecurityScan({
        input: target,
        notes,
        uid: user?.uid || profile?.uid,
        isDemoMode,
        evidenceFile,
        autoSyncFirebase: prefs.autoSyncFirebase
      });
      setResult(record);
    } catch (err) {
      setError(err.message || 'Security scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleQrUpload = async (file) => {
    if (!file) return;
    setError('');
    setScanning(true);
    try {
      const decoded = await decodeQrImageFile(file);
      if (decoded.previewUrl) setQrPreview(decoded.previewUrl);
      if (!decoded.ok) {
        setError(decoded.error || 'Failed to decode QR image.');
        setScanning(false);
        return;
      }
      setInput(decoded.decodedText);
      const record = await runUrlSecurityScan({
        input: decoded.decodedText,
        notes,
        uid: user?.uid || profile?.uid,
        isDemoMode,
        evidenceFile: file,
        autoSyncFirebase: prefs.autoSyncFirebase
      });
      setResult(record);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 cyber-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-navy-900">UPI URL &amp; QR Security Scanner</h3>
            <p className="text-xs text-slate-500">
              Inspects HTTPS, punycode, embedded credentials, IP hosts, shorteners &amp; phishing keywords.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Payment URL, UPI URI, or Payee VPA
          </label>
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="https://... or upi://pay?pa=merchant@okicici or payee@ybl"
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Incident Details / Notes (Optional — stored in Firestore)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Received via SMS / merchant support check"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyber-blue"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setInput(p.value);
                handleScan(p.value);
              }}
              className="px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="cursor-pointer flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700">
            <Upload className="w-4 h-4 text-cyber-blue" />
            <span>Choose QR Image</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleQrUpload(file);
                e.target.value = '';
              }}
            />
          </label>

          <label className="cursor-pointer flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700">
            <FileUp className="w-4 h-4 text-cyber-teal" />
            <span className="truncate">{evidenceFile ? evidenceFile.name : 'Attach Evidence (Optional)'}</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {qrPreview && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
            <img src={qrPreview} alt="Uploaded QR" className="w-16 h-16 object-contain rounded-lg bg-white border" />
            <p className="text-xs text-slate-600">QR image decoded locally and analyzed.</p>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => handleScan()}
          disabled={scanning}
          className="w-full py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          {scanning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Scanning Security Signals...</span>
            </>
          ) : (
            <span>Analyze Security Risk</span>
          )}
        </button>
      </div>

      <div className="lg:col-span-6 cyber-card p-6 space-y-5">
        {scanning ? (
          <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-10 h-10 text-cyber-blue animate-spin" />
            <p className="text-sm font-bold text-navy-900">Analyzing URL &amp; Phishing Indicators...</p>
            <p className="text-xs text-slate-500">Checking HTTPS, host patterns, embedded credentials &amp; keywords.</p>
          </div>
        ) : !result ? (
          <div className="py-14 text-center space-y-2 text-slate-500">
            <ShieldAlert className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-bold text-navy-900">Ready to Scan</p>
            <p className="text-xs max-w-sm mx-auto">
              Submit a payment link, UPI URI, or QR image to compute a transparent 0–100 risk assessment.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Computed Risk Score</p>
                <p className="text-4xl font-extrabold text-navy-900 mt-1">
                  {result.riskScore} <span className="text-base font-semibold text-slate-400">/ 100</span>
                </p>
              </div>
              <RiskBadge level={result.riskLevel} />
            </div>

            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  result.riskLevel === 'HIGH'
                    ? 'bg-red-500'
                    : result.riskLevel === 'MEDIUM'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${result.riskScore}%` }}
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-xs font-extrabold text-navy-900">Recommendation</p>
              <p className="text-xs text-slate-700 leading-relaxed">{result.recommendation}</p>
            </div>

            {prefs.riskThreshold === 'STRICT' && result.riskScore >= 20 && result.riskLevel === 'LOW' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                Strict Mode Alert: Score is {result.riskScore}/100 (≥ 20 threshold). Double-check this payee before proceeding.
              </div>
            )}

            <div>
              <p className="text-xs font-extrabold text-navy-900 mb-2">Detected Indicators &amp; Reasons</p>
              <ul className="space-y-2">
                {result.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    {result.riskLevel === 'HIGH' ? (
                      <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    ) : result.riskLevel === 'MEDIUM' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2">
              <span>Disclaimer: A Low Risk score does not guarantee a link is authentic. Educational assessment tool only.</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  result.source === 'firestore'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {result.source === 'firestore'
                  ? 'Saved to Firestore (Synced Web + Android)'
                  : result.syncError
                  ? `Saved Locally (${result.syncError})`
                  : 'Saved Locally (Sign in with Firebase to sync)'}
              </span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
