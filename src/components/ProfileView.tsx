import React, { useState } from 'react';
import { Mail, LogOut, Save, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { AnalysisResult, UserProfile } from '../types';
import { updateUserProfileInfo, resendVerificationEmail } from '../lib/firebase';

interface ProfileViewProps {
  user: UserProfile;
  analyses: AnalysisResult[];
  onLogout: () => void;
  onProfileUpdated: (displayName: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  analyses,
  onLogout,
  onProfileUpdated,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const totalAnalyses = analyses.length;
  const trueCount = analyses.filter((a) => a.verificationCategory === 'TRUE').length;
  const flaggedCount = analyses.filter(
    (a) => a.verificationCategory === 'FALSE' || a.verificationCategory === 'MISLEADING'
  ).length;

  const providerLabel =
    user.authProvider === 'google.com' ? 'Signed in with Google' : 'Signed in with Email & Password';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    setErrorMessage('');
    if (!displayName.trim()) {
      setErrorMessage('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfileInfo(user.uid, { displayName: displayName.trim() });
      onProfileUpdated(displayName.trim());
      setStatusMessage('Profile updated successfully.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setStatusMessage('');
    setErrorMessage('');
    setResending(true);
    try {
      await resendVerificationEmail();
      setStatusMessage('Verification email sent. Check your inbox and reload after verifying.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500" />

        {/* Header Profile Info */}
        <div className="flex flex-col md:flex-row items-center gap-6 pb-8 border-b border-slate-800">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-3xl object-cover border-2 border-cyan-400/60 shadow-xl shadow-cyan-500/20"
            />
          ) : (
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-500/30 to-purple-500/30 border-2 border-cyan-400/60 flex items-center justify-center text-3xl font-black text-cyan-200 uppercase">
              {user.displayName.slice(0, 2)}
            </div>
          )}
          <div className="text-center md:text-left min-w-0">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
              <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-200 uppercase">
                {providerLabel}
              </span>
              {user.emailVerified === false && (
                <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 uppercase">
                  Email Unverified
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white truncate">{user.displayName}</h2>
            <p className="text-xs text-slate-400 flex items-center justify-center md:justify-start gap-2 mt-1 truncate">
              <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
          </div>
        </div>

        {/* Account Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 my-8">
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 text-center">
            <div className="text-xs font-mono text-slate-400 uppercase mb-1">Total Analyses</div>
            <div className="text-3xl font-black font-mono text-white">{totalAnalyses}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 text-center">
            <div className="text-xs font-mono text-slate-400 uppercase mb-1">True Claims</div>
            <div className="text-3xl font-black font-mono text-emerald-400">{trueCount}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 text-center">
            <div className="text-xs font-mono text-slate-400 uppercase mb-1">False / Misleading</div>
            <div className="text-3xl font-black font-mono text-amber-400">{flaggedCount}</div>
          </div>
        </div>

        {/* Manage Account Settings */}
        <div className="space-y-4 mb-8">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Manage Profile</h3>

          {statusMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {user.emailVerified === false && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-amber-200">
                Verify your email address to enable cloud saving of your profile updates and analysis history.
              </p>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{resending ? 'Sending...' : 'Resend Email'}</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={120}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={saving || user.emailVerified === false}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 border border-cyan-500/40 text-cyan-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </form>
        </div>

        {/* Account Details */}
        <div className="space-y-4 mb-8">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Account Details</h3>
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-400">User ID</span>
              <span className="font-mono text-cyan-400 truncate">{user.uid}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-400">Authentication</span>
              <span className="font-mono text-slate-200">Firebase Authentication</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-400">Account Created</span>
              <span className="font-mono text-slate-200">{new Date(user.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="py-3 px-6 rounded-xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of TRUTH AI</span>
        </button>
      </div>
    </div>
  );
};
