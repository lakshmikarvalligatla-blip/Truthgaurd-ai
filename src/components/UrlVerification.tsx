import React, { useState } from 'react';
import { Globe, Sparkles, AlertCircle, Link } from 'lucide-react';
import { AnalysisResult } from '../types';
import { authenticatedPost } from '../lib/apiClient';

interface UrlVerificationProps {
  onStartAnalysis: (type: string) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: () => void;
}

export const UrlVerification: React.FC<UrlVerificationProps> = ({
  onStartAnalysis,
  onAnalysisComplete,
  onAnalysisError,
}) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please enter a valid public news article URL.');
      return;
    }
    setError('');
    setLoading(true);
    onStartAnalysis('url');

    try {
      const data = await authenticatedPost<AnalysisResult>('/api/analyze/url', { url: trimmed });
      onAnalysisComplete({ ...data, rawInput: trimmed });
    } catch (err: any) {
      onAnalysisError();
      setError(err?.message || 'Unable to verify this URL right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-pink-500 to-rose-600" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">URL & News Credibility Checker</h2>
            <p className="text-xs text-slate-400">
              Paste a public http(s) article URL to retrieve its content, verify claims, and explain any false statements.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Target Article URL
            </label>
            <div className="relative">
              <Link className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.reuters.com/..."
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3.5 pl-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-pink-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-rose-600 to-purple-600 text-white font-bold text-sm hover:opacity-90 disabled:opacity-60 shadow-xl shadow-pink-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Verifying...' : 'Verify Article URL'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
