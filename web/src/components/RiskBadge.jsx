import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert } from 'lucide-react';

export function RiskBadge({ level, score }) {
  const normalized = String(level || 'LOW').toUpperCase();

  if (normalized === 'HIGH') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
        <ShieldAlert className="w-3.5 h-3.5" />
        HIGH RISK{typeof score === 'number' ? ` (${score})` : ''}
      </span>
    );
  }

  if (normalized === 'MEDIUM') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        MEDIUM RISK{typeof score === 'number' ? ` (${score})` : ''}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
      <ShieldCheck className="w-3.5 h-3.5" />
      LOW RISK{typeof score === 'number' ? ` (${score})` : ''}
    </span>
  );
}
