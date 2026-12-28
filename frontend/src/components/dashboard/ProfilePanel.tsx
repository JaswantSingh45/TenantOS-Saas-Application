import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiFetch } from '../../lib/api.ts';

interface SessionRow {
  _id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
}

export function ProfilePanel() {
  const { user, refreshSessionData } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSessions = useCallback(async () => {
    try {
      const res = await apiFetch<{ sessions: SessionRow[] }>('/api/auth/sessions');
      setSessions(res.sessions);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setFeedback('');
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: { fullName, jobTitle, department },
      });
      await refreshSessionData();
      setFeedback('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password change failed.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    await apiFetch(`/api/auth/sessions/${id}`, { method: 'DELETE' });
    setSessions((prev) => prev.filter((s) => s._id !== id));
    setFeedback('Refresh session revoked.');
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Account Profile & Security</h1>
        <p className="mt-1 text-xs text-slate-500">
          {user?.email} · Role: <span className="font-medium text-[#0F172A]">{user?.roleName}</span> · Verified
          Account
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Personal Information</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Full name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Job title</label>
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Department</label>
            <input
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingProfile ? 'Saving...' : 'Update Profile'}</span>
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Change Password</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Current password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              New password (min 8 chars, letters & numbers)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{savingPassword ? 'Updating...' : 'Change Password'}</span>
          </button>
        </form>
      </div>

      {/* Active Refresh Token Sessions */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Active Sessions</h2>
          <p className="text-xs text-slate-500">Tracked HttpOnly refresh token families bound to your account.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {sessions.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">No active refresh sessions found.</div>
          ) : (
            sessions.map((s) => (
              <div key={s._id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-[#0F172A] truncate">{s.userAgent || 'Browser Session'}</div>
                  <div className="text-slate-500 font-mono text-[11px] mt-0.5 tabular-nums">
                    IP {s.ipAddress} · Started {new Date(s.createdAt).toLocaleString()} · Expires{' '}
                    {new Date(s.expiresAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Revoke</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
