import React, { useState } from 'react';
import { Image as ImageIcon, Upload, Sparkles, AlertCircle } from 'lucide-react';
import { AnalysisResult } from '../types';
import { authenticatedPost } from '../lib/apiClient';

interface ImageVerificationProps {
  onStartAnalysis: (type: string) => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: () => void;
}

export const ImageVerification: React.FC<ImageVerificationProps> = ({
  onStartAnalysis,
  onAnalysisComplete,
  onAnalysisError,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [promptContext, setPromptContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError('Image file is too large. Max size is 15MB.');
        return;
      }
      setError('');
      setImageName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageBase64) {
      setError('Please upload an image file (JPG, PNG, WebP) for analysis.');
      return;
    }
    setError('');
    setLoading(true);
    onStartAnalysis('image');

    try {
      const data = await authenticatedPost<AnalysisResult>('/api/analyze/image', {
        image: imageBase64,
        prompt: promptContext,
      });
      onAnalysisComplete({
        ...data,
        rawInput: promptContext.trim() ? `${imageName} — ${promptContext.trim()}` : imageName || 'Uploaded image',
      });
    } catch (err: any) {
      onAnalysisError();
      setError(err?.message || 'Unable to analyze this image right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-500 to-indigo-600" />

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
            <ImageIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Image Forensics & AI Detection</h2>
            <p className="text-xs text-slate-400">
              Upload JPG, PNG, or WebP images to evaluate visual manipulation indicators and related claims.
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
          <div className="border-2 border-dashed border-slate-800 hover:border-purple-500/50 rounded-3xl p-8 text-center transition-colors relative group bg-slate-950/40">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            {imagePreview ? (
              <div className="space-y-4">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="max-h-64 mx-auto rounded-2xl border border-slate-700 object-contain shadow-lg"
                />
                <div className="text-xs text-cyan-400 font-mono">
                  {imageName || 'Image loaded'}. Click or drag to replace.
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400 group-hover:scale-110 transition-transform">
                  <Upload className="w-8 h-8" />
                </div>
                <div className="text-sm font-semibold text-white">Drop image file here or click to browse</div>
                <div className="text-xs text-slate-500 font-mono">Supports JPG, PNG, JPEG, WebP (Max 15MB)</div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Context / Claim (Optional)
            </label>
            <input
              type="text"
              value={promptContext}
              onChange={(e) => setPromptContext(e.target.value)}
              placeholder="e.g., Claimed to be a photograph of an event yesterday"
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-bold text-sm hover:opacity-90 disabled:opacity-60 shadow-xl shadow-purple-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Analyzing...' : 'Run Forensic Image Analysis'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
