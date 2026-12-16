import React, { useCallback, useEffect, useState } from 'react';
import { Users, Activity, ShieldAlert, Lock, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { fetchAdminAnalytics } from '../services/assessmentService';
import { RiskBadge } from '../components/RiskBadge';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminAnalytics();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Unable to load admin telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (error) {
    return (
      <div className="cyber-card p-8 text-center space-y-3">
        <Lock className="w-10 h-10 text-red-500 mx-auto" />
        <h3 className="text-base font-extrabold text-navy-900">Restricted Admin Console</h3>
        <p className="text-xs text-red-700 max-w-md mx-auto">{error}</p>
      </div>
    );
  }

  if (loading || !stats) {
    return <div className="cyber-card p-8 text-center text-sm text-slate-500">Loading platform analytics...</div>;
  }

  const chartData = [
    { tier: 'Low Risk', count: stats.riskBreakdown.LOW },
    { tier: 'Medium Risk', count: stats.riskBreakdown.MEDIUM },
    { tier: 'High Risk', count: stats.riskBreakdown.HIGH }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-navy-900">Platform Admin Analytics</h3>
          <p className="text-xs text-slate-500">Role-protected telemetry across registered users &amp; assessments.</p>
        </div>
        <button
          onClick={loadStats}
          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="cyber-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Total Registered Users</p>
            <p className="text-3xl font-extrabold text-navy-900 mt-1">{stats.totalUsers}</p>
          </div>
          <Users className="w-7 h-7 text-cyber-blue" />
        </div>
        <div className="cyber-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Total Assessments</p>
            <p className="text-3xl font-extrabold text-navy-900 mt-1">{stats.totalAssessments}</p>
          </div>
          <Activity className="w-7 h-7 text-cyber-teal" />
        </div>
        <div className="cyber-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">High-Risk Flags</p>
            <p className="text-3xl font-extrabold text-red-600 mt-1">{stats.riskBreakdown.HIGH}</p>
          </div>
          <ShieldAlert className="w-7 h-7 text-red-500" />
        </div>
      </div>

      <div className="cyber-card p-6">
        <h4 className="text-sm font-extrabold text-navy-900 mb-4">Risk Category Statistics</h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="tier" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#0EA5E9" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="cyber-card p-6">
        <h4 className="text-sm font-extrabold text-navy-900 mb-4">Recent Platform Activity</h4>
        <div className="divide-y divide-slate-100">
          {stats.recentActivity.map((act) => (
            <div key={act.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy-900 truncate">{act.inputSummary}</p>
                <p className="text-[11px] text-slate-500">
                  {act.type} • UID: {act.uid?.slice(0, 10) || 'unknown'}
                </p>
              </div>
              <RiskBadge level={act.riskLevel} score={act.riskScore} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
