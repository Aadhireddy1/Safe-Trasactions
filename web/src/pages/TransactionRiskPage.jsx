import React, { useState } from 'react';
import { Activity, ShieldAlert, AlertTriangle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { runTransactionRiskAssessment } from '../services/assessmentService';
import { RiskBadge } from '../components/RiskBadge';

export function TransactionRiskPage() {
  const [amount, setAmount] = useState('');
  const [payeeVpa, setPayeeVpa] = useState('');
  const [notes, setNotes] = useState('');
  const [isNewPayee, setIsNewPayee] = useState(false);
  const [unknownContact, setUnknownContact] = useState(false);
  const [urgentRequest, setUrgentRequest] = useState(false);
  const [suspiciousRequest, setSuspiciousRequest] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const { user, profile, isDemoMode } = useAuth();
  const { prefs } = useSettings();

  const handleAssess = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid positive transaction amount.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const record = await runTransactionRiskAssessment({
        payload: {
          amount: numericAmount,
          payeeVpa: payeeVpa.trim(),
          isNewPayee,
          unknownContact,
          urgentRequest,
          suspiciousRequest
        },
        notes,
        uid: user?.uid || profile?.uid,
        isDemoMode,
        autoSyncFirebase: prefs.autoSyncFirebase
      });
      setResult(record);
    } catch (err) {
      setError(err.message || 'Transaction risk assessment failed.');
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (type) => {
    if (type === 'safe') {
      setAmount('450');
      setPayeeVpa('freshmart@okicici');
      setIsNewPayee(false);
      setUnknownContact(false);
      setUrgentRequest(false);
      setSuspiciousRequest(false);
    } else {
      setAmount('55000');
      setPayeeVpa('kyc.support@paytmm');
      setIsNewPayee(true);
      setUnknownContact(true);
      setUrgentRequest(true);
      setSuspiciousRequest(true);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleAssess} className="lg:col-span-6 cyber-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-cyber-teal flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-navy-900">Transaction Risk Assessment</h3>
            <p className="text-xs text-slate-500">
              Analyze contextual fraud indicators before sending money.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
          <Lock className="w-4 h-4 text-cyber-blue shrink-0 mt-0.5" />
          <span>
            <strong>Privacy Guarantee:</strong> Never enter your UPI PIN, OTP, CVV, or bank password in this or any assessment tool.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset('safe')}
            className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
          >
            Load Low-Risk Scenario
          </button>
          <button
            type="button"
            onClick={() => applyPreset('high')}
            className="px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
          >
            Simulate High-Risk Scam
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Demo Amount (INR)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (INR)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Payee VPA (Optional)</label>
            <input
              type="text"
              value={payeeVpa}
              onChange={(e) => setPayeeVpa(e.target.value)}
              placeholder="merchant@okicici"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Additional Transaction Details / Notes (Optional — stored in Firestore)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Caller claimed KYC refund, marketplace advance"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyber-blue"
          />
        </div>

        <div className="space-y-3 pt-1">
          <p className="text-xs font-extrabold text-navy-900 uppercase tracking-wider">Risk Indicators</p>

          {[
            {
              label: 'New Payee (No prior trusted payment history)',
              checked: isNewPayee,
              onChange: setIsNewPayee
            },
            {
              label: 'Unknown Contact (Caller or sender is unverified)',
              checked: unknownContact,
              onChange: setUnknownContact
            },
            {
              label: 'Urgent Payment Request (Threat of suspension or expiry)',
              checked: urgentRequest,
              onChange: setUrgentRequest
            },
            {
              label: 'Suspicious Payment Request (Collect trap, refund, or prize claim)',
              checked: suspiciousRequest,
              onChange: setSuspiciousRequest
            }
          ].map((item) => (
            <label
              key={item.label}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100"
            >
              <span className="text-xs font-semibold text-slate-700">{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                className="w-4 h-4 accent-navy-900 rounded"
              />
            </label>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Evaluating Transaction Risk...</span>
            </>
          ) : (
            <span>Assess Transaction Risk</span>
          )}
        </button>
      </form>

      {/* Assessment Result */}
      <div className="lg:col-span-6 cyber-card p-6 space-y-5">
        {!result ? (
          <div className="py-16 text-center space-y-2 text-slate-500">
            <Activity className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-bold text-navy-900">Transaction Risk Report</p>
            <p className="text-xs max-w-sm mx-auto">
              Enter a demo transaction scenario to receive a 0–100 score, classification, and recommended safety actions.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Transaction Risk Score</p>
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

            <div>
              <p className="text-xs font-extrabold text-navy-900 mb-2">Assessment Reasons</p>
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

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-xs font-extrabold text-navy-900">Recommended Safety Actions</p>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {(result.recommendedActions || [result.recommendation]).map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end">
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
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
            </div>

            {prefs.riskThreshold === 'STRICT' && result.riskScore >= 20 && result.riskLevel === 'LOW' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                Strict Mode Alert: Risk score {result.riskScore}/100 triggered early verification threshold (≥ 20).
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
