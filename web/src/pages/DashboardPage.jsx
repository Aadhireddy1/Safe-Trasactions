import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Activity,
  RefreshCw,
  ArrowRight,
  Lightbulb
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import {
  fetchUserAssessments,
  readLocalAssessmentsSnapshot,
  subscribeToUserAssessments
} from '../services/assessmentService';
import { RiskBadge } from '../components/RiskBadge';

const RISK_COLORS = {
  LOW: '#10B981',
  MEDIUM: '#F59E0B',
  HIGH: '#EF4444'
};

export function DashboardPage({ onNavigate }) {
  const { user, profile, isDemoMode } = useAuth();
  const { t, prefs } = useSettings();
  const [assessments, setAssessments] = useState(() => readLocalAssessmentsSnapshot(user?.uid || profile?.uid));
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    const uid = user?.uid || profile?.uid;
    setAssessments(readLocalAssessmentsSnapshot(uid));
    try {
      const items = await fetchUserAssessments(uid, isDemoMode);
      setAssessments(items);
    } finally {
      setLoading(false);
    }
  }, [user, profile, isDemoMode]);

  useEffect(() => {
    const uid = user?.uid || profile?.uid;
    setAssessments(readLocalAssessmentsSnapshot(uid));
    const unsubscribe = subscribeToUserAssessments(uid, isDemoMode, (items) => {
      setAssessments(items);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user, profile?.uid, isDemoMode]);

  const totalAssessments = assessments.length;
  const urlScans = assessments.filter((a) => a.type !== 'TRANSACTION');
  const safeUrlsChecked = urlScans.filter((a) => a.riskLevel === 'LOW').length;
  const suspiciousUrlsDetected = urlScans.filter((a) => a.riskLevel !== 'LOW').length;
  const highRiskAssessments = assessments.filter((a) => a.riskLevel === 'HIGH').length;

  const pieData = [
    { name: 'Low Risk (0-29)', value: assessments.filter((a) => a.riskLevel === 'LOW').length, color: RISK_COLORS.LOW },
    { name: 'Medium Risk (30-64)', value: assessments.filter((a) => a.riskLevel === 'MEDIUM').length, color: RISK_COLORS.MEDIUM },
    { name: 'High Risk (65-100)', value: highRiskAssessments, color: RISK_COLORS.HIGH }
  ].filter((d) => d.value > 0);

  const barData = [
    { category: 'URL / UPI', count: urlScans.length },
    { category: 'Transaction', count: assessments.filter((a) => a.type === 'TRANSACTION').length },
    { category: 'Safe (Low)', count: assessments.filter((a) => a.riskLevel === 'LOW').length },
    { category: 'Flagged (Med+High)', count: assessments.filter((a) => a.riskLevel !== 'LOW').length }
  ];

  const tips = [
    'Verify the URL uses HTTPS and an official bank/PSP domain before tapping pay.',
    'You never have to enter your UPI PIN or scan a QR code to receive money or refunds.',
    'Treat urgent KYC suspension messages or prize claims from unknown contacts as high risk.'
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-navy-900">
            {t.welcome}, {profile?.displayName || 'User'}
          </h3>
          <p className="text-sm text-slate-500">
            {t.dashSub}{' '}
            <span className="inline-block ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-cyber-blue border border-sky-200">
              {user && !isDemoMode ? `Firestore Sync: ${user.email}` : 'Offline Mode'}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.btnRefresh}
          </button>
          <button
            onClick={() => onNavigate('settings')}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            {prefs.riskThreshold === 'STRICT' ? 'Mode: Strict' : 'Mode: Standard'}
          </button>
          <button
            onClick={() => onNavigate('scanner')}
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <span>{t.btnNewScan}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: t.kpiTotal,
            value: totalAssessments,
            sub: 'All URL & transaction checks',
            icon: Activity,
            accent: 'text-cyber-blue bg-sky-50'
          },
          {
            label: t.kpiSafe,
            value: safeUrlsChecked,
            sub: 'Low risk URL/UPI scans (0–29)',
            icon: ShieldCheck,
            accent: 'text-emerald-600 bg-emerald-50'
          },
          {
            label: t.kpiSuspicious,
            value: suspiciousUrlsDetected,
            sub: 'Medium or High risk URL/UPI scans',
            icon: AlertTriangle,
            accent: 'text-amber-600 bg-amber-50'
          },
          {
            label: t.kpiHigh,
            value: highRiskAssessments,
            sub: 'Score 65–100 across modules',
            icon: ShieldAlert,
            accent: 'text-red-600 bg-red-50'
          }
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="cyber-card p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-500">{kpi.label}</p>
                <p className="text-3xl font-extrabold text-navy-900 mt-1.5">{kpi.value}</p>
                <p className="text-[11px] text-slate-400 mt-1">{kpi.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="cyber-card p-6">
          <h4 className="text-sm font-extrabold text-navy-900">Risk Distribution Chart</h4>
          <p className="text-xs text-slate-500 mb-4">Breakdown of your assessments by risk classification</p>

          {pieData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 text-sm">
              <p>No assessments recorded yet.</p>
              <button
                onClick={() => onNavigate('scanner')}
                className="mt-3 px-4 py-2 rounded-xl bg-sky-50 text-cyber-blue text-xs font-bold hover:bg-sky-100"
              >
                Run First URL Scan
              </button>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={4}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="cyber-card p-6">
          <h4 className="text-sm font-extrabold text-navy-900">Assessment Volume by Category</h4>
          <p className="text-xs text-slate-500 mb-4">Comparison of URL scans, transaction checks, and risk outcomes</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0EA5E9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 cyber-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-extrabold text-navy-900">Recent Assessment History</h4>
              <p className="text-xs text-slate-500">Latest 5 security checks saved under your account</p>
            </div>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-bold text-cyber-blue hover:underline"
            >
              View All
            </button>
          </div>

          {assessments.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Run a UPI URL scan or Transaction Risk check to see your assessment logs here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {assessments.slice(0, 5).map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">{item.inputSummary}</p>
                    <p className="text-xs text-slate-500">
                      {item.type} • {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <RiskBadge level={item.riskLevel} score={item.riskScore} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cyber-card p-6 bg-navy-900 text-white border-navy-800">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-cyber-teal" />
            <h4 className="text-sm font-extrabold">Security Tips</h4>
          </div>
          <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
            {tips.map((tip, idx) => (
              <li key={idx} className="p-3 rounded-xl bg-navy-800/80 border border-navy-700">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
