import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Sparkles } from 'lucide-react';

interface CurtainRevealProps {
  /** Increment to replay the curtain close -> open animation */
  triggerKey?: number;
  /** Optional delay (ms) before automatically parting open */
  autoOpenDelayMs?: number;
  /** Heading shown at the center seam before curtains open */
  title?: string;
  /** Subtitle shown under heading before curtains open */
  subtitle?: string;
  /** Whether to cover the entire viewport (fixed) or fill its relative parent (absolute) */
  fullScreen?: boolean;
}

export const CurtainReveal: React.FC<CurtainRevealProps> = ({
  triggerKey = 0,
  autoOpenDelayMs = 650,
  title = 'TRUTH AI',
  subtitle = 'Click anywhere or wait to reveal',
  fullScreen = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, autoOpenDelayMs);
    return () => window.clearTimeout(timer);
  }, [triggerKey, autoOpenDelayMs]);

  const positionClass = fullScreen ? 'fixed inset-0 z-50' : 'absolute inset-0 z-20';

  return (
    <div
      className={`${positionClass} overflow-hidden ${isOpen ? 'pointer-events-none' : 'cursor-pointer'}`}
      onClick={() => {
        if (!isOpen) setIsOpen(true);
      }}
      aria-hidden={isOpen}
    >
      {/* Left Pleated Curtain Panel */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{
          x: isOpen ? '-103%' : '0%',
          skewX: isOpen ? -2.5 : 0,
        }}
        transition={{
          duration: 1.45,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute top-0 bottom-0 left-0 w-[51%] origin-top will-change-transform bg-[repeating-linear-gradient(90deg,#020617_0px,#0f172a_18px,#1e1b4b_38px,#0c1933_58px,#020617_76px)] border-r-2 border-cyan-400/70 shadow-[12px_0_45px_rgba(0,0,0,0.9)]"
      >
        {/* Inner ambient sheen gradient across curtain height */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_90%_35%,rgba(34,211,238,0.16),transparent_65%),linear-gradient(180deg,rgba(2,6,23,0.75)_0%,rgba(2,6,23,0.05)_30%,rgba(2,6,23,0.25)_75%,rgba(2,6,23,0.9)_100%)]" />
        {/* Luminous cyan-purple inner edge ribbon */}
        <div className="absolute top-0 bottom-0 right-0 w-1.5 bg-gradient-to-b from-cyan-300 via-indigo-400 to-purple-500 opacity-90" />
        {/* Vertical fold highlight lines */}
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0px,transparent_36px,rgba(56,189,248,0.07)_39px,transparent_44px)]" />
      </motion.div>

      {/* Right Pleated Curtain Panel */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{
          x: isOpen ? '103%' : '0%',
          skewX: isOpen ? 2.5 : 0,
        }}
        transition={{
          duration: 1.45,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute top-0 bottom-0 right-0 w-[51%] origin-top will-change-transform bg-[repeating-linear-gradient(90deg,#020617_0px,#0c1933_18px,#1e1b4b_38px,#0f172a_58px,#020617_76px)] border-l-2 border-purple-400/70 shadow-[-12px_0_45px_rgba(0,0,0,0.9)]"
      >
        {/* Inner ambient sheen gradient across curtain height */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_10%_35%,rgba(167,139,250,0.16),transparent_65%),linear-gradient(180deg,rgba(2,6,23,0.75)_0%,rgba(2,6,23,0.05)_30%,rgba(2,6,23,0.25)_75%,rgba(2,6,23,0.9)_100%)]" />
        {/* Luminous purple-cyan inner edge ribbon */}
        <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-gradient-to-b from-purple-400 via-indigo-400 to-cyan-300 opacity-90" />
        {/* Vertical fold highlight lines */}
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0px,transparent_36px,rgba(167,139,250,0.07)_39px,transparent_44px)]" />
      </motion.div>

      {/* Top Stage Valance / Pelmet */}
      <motion.div
        initial={{ y: '0%' }}
        animate={{ y: isOpen ? '-100%' : '0%' }}
        transition={{
          duration: 1.0,
          delay: isOpen ? 0.25 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute top-0 left-0 right-0 h-8 sm:h-10 bg-[repeating-linear-gradient(90deg,#020617_0px,#0f172a_24px,#1e1b4b_48px,#020617_72px)] border-b border-cyan-500/40 shadow-[0_8px_24px_rgba(0,0,0,0.7)]"
      />

      {/* Center Seam Emblem & Open Prompt */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            key="seam-emblem"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-[0_0_50px_rgba(34,211,238,0.45)] mb-4 border border-cyan-300/40">
              <ShieldCheck className="w-9 h-9 sm:w-11 sm:h-11 text-white" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
              {title}
            </h2>
            <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-950/90 border border-cyan-500/40 text-xs font-medium text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>{subtitle}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
