import React, { useState } from 'react';
import { Mic, Sparkles, AlertCircle, Volume2 } from 'lucide-react';
import { AnalysisResult } from '../types';
import { authenticatedPost } from '../lib/apiClient';

interface AudioVerificationProps {
  onStartAnalysis: (type: string) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: () => void;
}

export const AudioVerification: React.FC<AudioVerificationProps> = ({
  onStartAnalysis,
  onAnalysisComplete,
  onAnalysisError,
}) => {
  const [audioName, setAudioName] = useState('');
  const [audioData, setAudioData] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioName(file.name);
    if (file.size <= 10 * 1024 * 1024) {
      setError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const match = result.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          setAudioMime(match[1]);
          setAudioData(match[2]);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setAudioData(null);
      setAudioMime(null);
      setError('Files over 10MB cannot be uploaded directly. Please paste a transcript below to verify the claim.');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioName && !description.trim()) {
      setError('Please upload an audio file (under 10MB) or enter a transcript/claim to verify.');
      return;
    }
    setError('');
    setLoading(true);
    onStartAnalysis('audio');

    try {
      const data = await authenticatedPost<AnalysisResult>('/api/analyze/audio', {
        audioName,
        description: description.trim(),
        mediaData: audioData,
        mimeType: audioMime,
      });
      onAnalysisComplete({
        ...data,
        rawInput: [audioName, description.trim()].filter(Boolean).join(' — '),
      });
    } catch (err: any) {
      onAnalysisError();
      setError(err?.message || 'Unable to analyze this audio right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 to-orange-600" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Mic className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Audio & Synthetic Voice Analyzer</h2>
            <p className="text-xs text-slate-400">
              Upload an audio clip (under 10MB) or provide context to evaluate spoken claims and possible synthesis cues.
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
          <div className="border-2 border-dashed border-slate-800 hover:border-amber-500/50 rounded-3xl p-8 text-center bg-slate-950/40 relative group cursor-pointer">
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 group-hover:scale-110 transition-transform">
                <Volume2 className="w-8 h-8" />
              </div>
              <div className="text-sm font-semibold text-white">
                {audioName ? `Selected Audio: ${audioName}` : 'Drop audio file here or browse (MP3, WAV, AAC)'}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Direct audio analysis supported up to 10MB
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Spoken Claim / Transcript (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., What is claimed in the recording?"
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-yellow-500 text-white font-bold text-sm hover:opacity-90 disabled:opacity-60 shadow-xl shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Analyzing...' : 'Run Audio Verification'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
