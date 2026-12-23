import React, { useState } from 'react';
import { Video, Sparkles, AlertCircle, Film } from 'lucide-react';
import { AnalysisResult } from '../types';
import { authenticatedPost } from '../lib/apiClient';

interface VideoVerificationProps {
  onStartAnalysis: (type: string) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: () => void;
}

export const VideoVerification: React.FC<VideoVerificationProps> = ({
  onStartAnalysis,
  onAnalysisComplete,
  onAnalysisError,
}) => {
  const [videoName, setVideoName] = useState('');
  const [videoData, setVideoData] = useState<string | null>(null);
  const [videoMime, setVideoMime] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoName(file.name);
    if (file.size <= 10 * 1024 * 1024) {
      setError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const match = result.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          setVideoMime(match[1]);
          setVideoData(match[2]);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setVideoData(null);
      setVideoMime(null);
      setError('Files over 10MB cannot be uploaded directly. Please add a description/transcript to verify the claim.');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoName && !description.trim()) {
      setError('Please upload a video file (under 10MB) or enter a description of the video claim.');
      return;
    }
    setError('');
    setLoading(true);
    onStartAnalysis('video');

    try {
      const data = await authenticatedPost<AnalysisResult>('/api/analyze/video', {
        videoName,
        description: description.trim(),
        mediaData: videoData,
        mimeType: videoMime,
      });
      onAnalysisComplete({
        ...data,
        rawInput: [videoName, description.trim()].filter(Boolean).join(' — '),
      });
    } catch (err: any) {
      onAnalysisError();
      setError(err?.message || 'Unable to analyze this video right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 to-teal-600" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Video Deepfake & Claim Verification</h2>
            <p className="text-xs text-slate-400">
              Upload a short video clip (under 10MB) or describe the claim to check for inconsistencies and errors.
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
          <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-3xl p-8 text-center bg-slate-950/40 relative group cursor-pointer">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 group-hover:scale-110 transition-transform">
                <Film className="w-8 h-8" />
              </div>
              <div className="text-sm font-semibold text-white">
                {videoName ? `Selected: ${videoName}` : 'Drop video file here or browse (MP4, MOV, WebM)'}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Direct video inspection supported up to 10MB
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Video Claim / Context
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Describe what the video shows or claims"
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-500 text-white font-bold text-sm hover:opacity-90 disabled:opacity-60 shadow-xl shadow-emerald-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Analyzing...' : 'Run Video Verification'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
