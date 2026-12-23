import React, { useState } from 'react';
import { FileText, Sparkles, Globe2, AlertCircle } from 'lucide-react';
import { AnalysisResult } from '../types';
import { authenticatedPost } from '../lib/apiClient';

interface TextVerificationProps {
  onStartAnalysis: (type: string) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: () => void;
}

export const TextVerification: React.FC<TextVerificationProps> = ({
  onStartAnalysis,
  onAnalysisComplete,
  onAnalysisError,
}) => {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sampleTexts = [
    'Breaking: Scientists confirm that drinking 3 liters of carbonated energy drinks daily instantly reverses aging and eliminates cellular damage according to a secret leaked memo.',
    'The Earth orbits the Sun once every 365.25 days, which is why a leap day is added roughly every four years.',
    'The Great Wall of China is the only man-made structure visible from the Moon with the naked eye.',
  ];

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Please paste or enter a statement, article, or post to verify.');
      return;
    }
    setError('');
    setLoading(true);
    onStartAnalysis('text');

    try {
      const data = await authenticatedPost<AnalysisResult>('/api/analyze/text', { text, language });
      onAnalysisComplete({ ...data, rawInput: text.trim() });
    } catch (err: any) {
      onAnalysisError();
      setError(err?.message || 'Unable to reach the verification service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 to-blue-600" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Text & Claim Verification</h2>
            <p className="text-xs text-slate-400">
              Submit any statement, article, or message to get a true/false percentage and an explanation of any error.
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
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Source Text / Statement
              </label>
              <div className="flex items-center gap-2">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-xs text-cyan-300 rounded-lg px-2.5 py-1 focus:outline-none focus:border-cyan-500"
                >
                  <option value="en">English (Global)</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                  <option value="ja">日本語</option>
                  <option value="zh">中文</option>
                </select>
              </div>
            </div>

            <textarea
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste article text, rumor, or statement here to verify whether it is true or false..."
              className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors resize-y shadow-inner"
            />
          </div>

          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block mb-2">
              Or try an example statement:
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {sampleTexts.map((sample, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setText(sample)}
                  className="text-left bg-slate-950/50 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-3 text-xs text-slate-300 transition-colors line-clamp-3 cursor-pointer"
                >
                  <span className="text-cyan-400 font-mono text-[10px] block mb-1">Example #{idx + 1}</span>
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 text-white font-bold text-sm hover:opacity-90 disabled:opacity-60 shadow-xl shadow-cyan-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Verifying...' : 'Verify Statement Now'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
