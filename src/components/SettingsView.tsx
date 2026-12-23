import React, { useEffect, useState } from 'react';
import { Settings, Check, AlertCircle } from 'lucide-react';
import { loadUserPreferences, saveUserPreferences, type UserPreferences } from '../lib/firebase';

interface SettingsViewProps {
  userId: string;
  emailVerified?: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ userId, emailVerified = true }) => {
  const [strictness, setStrictness] = useState<UserPreferences['strictness']>('balanced');
  const [autoReport, setAutoReport] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchPrefs = async () => {
      try {
        const prefs = await loadUserPreferences(userId);
        if (active) {
          setStrictness(prefs.strictness);
          setAutoReport(prefs.autoReport);
        }
      } catch {
        // Leave defaults if preferences doc cannot be fetched yet
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchPrefs();
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      await saveUserPreferences(userId, { strictness, autoReport });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-500 to-cyan-500" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">System Settings</h2>
            <p className="text-xs text-slate-400">
              Manage your fact-checking preferences saved privately under your account.
            </p>
          </div>
        </div>

        {saved && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Preferences saved to your account.</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Active Verification Models
                  </div>
                  <div className="text-sm font-mono text-cyan-300 mt-1">
                    gemini-helium (primary) → gemini-3.5-flash-lite (auto fallback)
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 uppercase">
                  No App Limit
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Automatic retry and model failover are enabled for high-demand spikes. TRUTH AI sets no app-side cap on text or search checks (upstream Gemini API tier limits still apply).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Fact-Checking Strictness Preference
              </label>
              <select
                value={strictness}
                disabled={loading}
                onChange={(e) => setStrictness(e.target.value as UserPreferences['strictness'])}
                className="w-full bg-slate-950 border border-slate-800 text-sm text-white rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-500"
              >
                <option value="balanced">Balanced (Standard consensus check)</option>
                <option value="strict">High Strictness (Requires multi-source verification)</option>
                <option value="lenient">Exploratory (Highlights hypotheses)</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div>
                <div className="text-sm font-semibold text-white">Auto-Save Verification History</div>
                <div className="text-xs text-slate-400">
                  Automatically save completed analyses to your private account history.
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoReport}
                disabled={loading}
                onChange={(e) => setAutoReport(e.target.checked)}
                className="w-5 h-5 rounded border-slate-800 bg-slate-900 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || loading || !emailVerified}
            className="py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            {saving ? 'Saving...' : 'Save System Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
};
