import React, { useEffect, useState } from 'react';
import { User, Mail, KeyRound, LogOut, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProfilePage({ onNavigate }) {
  const { user, profile, isDemoMode, updateUserDisplayName, resetPassword, logout } = useAuth();
  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [phoneInput, setPhoneInput] = useState(profile?.phone || '');
  const [notesInput, setNotesInput] = useState(profile?.notes || '');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setNameInput(profile.displayName || '');
      setPhoneInput(profile.phone || '');
      setNotesInput(profile.notes || '');
    }
  }, [profile]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    setStatus('');
    setError('');
    try {
      await updateUserDisplayName(nameInput, { phone: phoneInput, notes: notesInput });
      setStatus('User details saved to Firestore & synced across Web and Android.');
    } catch (err) {
      setError(err.message || 'Failed to update user details.');
    }
  };

  const handleReset = async () => {
    if (!profile?.email || isDemoMode) return;
    setStatus('');
    setError('');
    try {
      await resetPassword(profile.email);
      setStatus(`Password reset email sent to ${profile.email}.`);
    } catch (err) {
      setError(err.message || 'Unable to send reset email.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="cyber-card p-6 space-y-5">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="w-14 h-14 rounded-2xl bg-navy-900 text-cyber-blue flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-navy-900">{profile?.displayName || 'User'}</h3>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{profile?.email || 'Local Evaluation Mode'}</span>
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <p className="text-slate-500 font-semibold">User ID (UID)</p>
          <p className="font-mono font-bold text-navy-900 mt-1 break-all">
            {user?.uid || profile?.uid || 'demo-local-user'}
          </p>
        </div>

        <form onSubmit={handleSaveName} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Display Name</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter display name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number (Optional)</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Account Notes / Organization</label>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Department, bank handle notes..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-blue"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
          >
            Save Changes to Firestore
          </button>
        </form>

        {status && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>{status}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-100">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-sky-800 flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Theme, Language &amp; Security Settings</span>
            </button>
          )}
          {!isDemoMode && profile?.email && (
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>Send Password Reset Email</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
