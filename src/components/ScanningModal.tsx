import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, CheckCircle2, ArrowLeft } from 'lucide-react';

interface ScanningModalProps {
  contentType: string;
  onComplete: () => void;
  onCancel?: () => void;
}

const getStages = (contentType: string) => [
  `Preparing ${contentType} input for analysis...`,
  'Extracting factual claims and key statements...',
  'Evaluating truthfulness and checking for errors...',
  'Estimating true/false percentages and writing explanation...',
];

export const ScanningModal: React.FC<ScanningModalProps> = ({ contentType, onComplete, onCancel }) => {
  const stages = getStages(contentType);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stageInterval = setInterval(() => {
      setCurrentStageIndex((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, 900);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) {
          return 94;
        }
        return prev + 2;
      });
    }, 60);

    return () => {
      clearInterval(stageInterval);
      clearInterval(progressInterval);
    };
  }, [stages.length]);

  useEffect(() => {
    if (progress === 100) {
      onComplete();
    }
  }, [progress, onComplete]);

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 text-center relative overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.25)]"
      >
        <motion.div
          animate={{ y: [-150, 250, -150] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none z-20"
        />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1)_0%,transparent_70%)] pointer-events-none" />

        <div className="relative z-10">
          <div className="relative w-24 h-24 mx-auto mb-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-500/40 animate-spin" style={{ animationDuration: '10s' }} />
            <div className="absolute inset-2 rounded-full border border-purple-500/30 animate-spin" style={{ animationDuration: '6s', animationDirection: 'reverse' }} />
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.5)]">
              <Brain className="w-7 h-7 text-white animate-pulse" />
            </div>
          </div>

          <h3 className="text-xl font-extrabold text-white mb-1 uppercase tracking-wide">
            Analyzing {contentType.toUpperCase()}
          </h3>
          <p className="text-xs text-cyan-400 font-mono mb-6">
            Waiting for verification response...
          </p>

          <div className="relative w-28 h-28 mx-auto mb-6 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r="54"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-800"
                fill="transparent"
              />
              <circle
                cx="64"
                cy="64"
                r="54"
                stroke="url(#scanGradient)"
                strokeWidth="8"
                strokeDasharray={339}
                strokeDashoffset={339 - (339 * progress) / 100}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-100"
              />
              <defs>
                <linearGradient id="scanGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-black font-mono text-white">{progress}%</span>
              <span className="text-[10px] text-slate-400 uppercase">Scanning</span>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 text-left space-y-2 mb-5">
            {stages.map((stage, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 text-xs transition-all ${
                    isCurrent ? 'text-cyan-300 font-semibold' : isPast ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                >
                  {isPast ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <div className="w-4 h-4 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-800 shrink-0" />
                  )}
                  <span className="truncate">{stage}</span>
                </div>
              );
            })}
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
