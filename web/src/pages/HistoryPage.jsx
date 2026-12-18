import React, { useCallback, useEffect, useState } from 'react';
import { History, Download, Search, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import {
  fetchUserAssessments,
  readLocalAssessmentsSnapshot,
  subscribeToUserAssessments
} from '../services/assessmentService';
import { RiskBadge } from '../components/RiskBadge';

export function HistoryPage() {
  const { user, profile, isDemoMode } = useAuth();
  const { t } = useSettings();
  const [items, setItems] = useState(() => readLocalAssessmentsSnapshot(user?.uid || profile?.uid));
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(async () => {
    const uid = user?.uid || profile?.uid;
    setItems(readLocalAssessmentsSnapshot(uid));
    try {
      const data = await fetchUserAssessments(uid, isDemoMode);
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, [user, profile, isDemoMode]);

  useEffect(() => {
    const uid = user?.uid || profile?.uid;
    setItems(readLocalAssessmentsSnapshot(uid));
    const unsubscribe = subscribeToUserAssessments(uid, isDemoMode, (data) => {
      setItems(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user, profile?.uid, isDemoMode]);

  const filtered = items.filter((item) => {
    if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
    if (levelFilter !== 'ALL' && item.riskLevel !== levelFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.inputSummary.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.reasons.some((r) => r.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const exportCsv = () => {
    const header = 'id,date,type,inputSummary,riskScore,riskLevel';
    const rows = filtered.map((r) =>
      [
        r.id,
        `"${new Date(r.createdAt).toISOString()}"`,
        r.type,
        `"${String(r.inputSummary).replace(/"/g, '""')}"`,
        r.riskScore,
        r.riskLevel
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'upi-security-assessment-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="cyber-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-navy-900">{t.navHistory}</h3>
              <p className="text-xs text-slate-500">
                Private records associated with your authenticated UID ({filtered.length} shown).
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={load}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={exportCsv}
              className="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search URL, VPA, or reason..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-cyber-blue"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="ALL">All Types</option>
            <option value="URL">URL / UPI Scans</option>
            <option value="TRANSACTION">Transaction Assessments</option>
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="LOW">Low Risk (0–29)</option>
            <option value="MEDIUM">Medium Risk (30–64)</option>
            <option value="HIGH">High Risk (65–100)</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No matching assessment records found.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isOpen = expandedId === item.id;
              return (
                <div key={item.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-navy-900 truncate">{item.inputSummary}</p>
                        {item.platform && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-50 text-cyber-blue text-[10px] font-bold uppercase shrink-0">
                            {item.platform}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.type} • {new Date(item.createdAt).toLocaleString()} • {item.source === 'firestore' ? 'Cloud Firestore' : 'Local'}
                      </p>
                    </div>
                    <RiskBadge level={item.riskLevel} score={item.riskScore} />
                  </button>

                  {isOpen && (
                    <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      {item.notes && (
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                          <span className="font-bold text-navy-900">Notes: </span>
                          {item.notes}
                        </div>
                      )}
                      <p className="text-xs font-extrabold text-navy-900">Assessment Details &amp; Reasons</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                        {item.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
