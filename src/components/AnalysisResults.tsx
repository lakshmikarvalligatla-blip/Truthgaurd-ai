import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
  ExternalLink,
  Download,
  Copy,
  RotateCcw,
  Sparkles,
  FileText,
  Check,
  Info,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AnalysisResult } from '../types';

interface AnalysisResultsProps {
  result: AnalysisResult;
  onReset: () => void;
  onSaveReport: (result: AnalysisResult) => void;
}

export const AnalysisResults: React.FC<AnalysisResultsProps> = ({ result, onReset, onSaveReport }) => {
  const [copied, setCopied] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const truePct =
    typeof result.truePercentage === 'number'
      ? Math.max(0, Math.min(100, Math.round(result.truePercentage)))
      : Math.max(0, Math.min(100, Math.round(result.credibilityScore)));
  const falsePct =
    typeof result.falsePercentage === 'number'
      ? Math.max(0, Math.min(100, Math.round(result.falsePercentage)))
      : 100 - truePct;

  useEffect(() => {
    if (result.verificationCategory === 'TRUE') {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  }, [result]);

  const getCategoryMeta = (category: string) => {
    switch (category) {
      case 'TRUE':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          panel: 'bg-emerald-500/5 border-emerald-500/25',
          headingColor: 'text-emerald-300',
          icon: CheckCircle,
          reasonTitle: 'Why This Statement Is Supported',
        };
      case 'FALSE':
        return {
          bg: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
          panel: 'bg-rose-500/10 border-rose-500/30',
          headingColor: 'text-rose-300',
          icon: XCircle,
          reasonTitle: 'Why This Statement Is Wrong',
        };
      case 'MISLEADING':
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
          panel: 'bg-amber-500/10 border-amber-500/30',
          headingColor: 'text-amber-300',
          icon: AlertTriangle,
          reasonTitle: 'Why This Statement Is Misleading',
        };
      case 'OUTDATED':
        return {
          bg: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
          panel: 'bg-blue-500/10 border-blue-500/30',
          headingColor: 'text-blue-300',
          icon: Clock,
          reasonTitle: 'Why This Statement Is Outdated',
        };
      case 'UNVERIFIED':
      default:
        return {
          bg: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
          panel: 'bg-purple-500/10 border-purple-500/30',
          headingColor: 'text-purple-300',
          icon: HelpCircle,
          reasonTitle: 'Why This Cannot Be Verified Yet',
        };
    }
  };

  const meta = getCategoryMeta(result.verificationCategory);
  const BadgeIcon = meta.icon;
  const whyText = result.whyItIsWrong?.trim() || result.aiExplanation || result.summary;

  const handleCopy = () => {
    const lines = [
      `TRUTH AI Fact Verification Report (${result.analysisId})`,
      result.rawInput ? `Submitted Input: ${result.rawInput}` : '',
      `Verdict: ${result.verificationCategory}`,
      `True Percentage: ${truePct}% | False / Risk Percentage: ${falsePct}%`,
      `Summary: ${result.summary}`,
      `${meta.reasonTitle}: ${whyText}`,
      result.correctedFact ? `Corrected Fact: ${result.correctedFact}` : '',
      result.limitations ? `Limitations: ${result.limitations}` : '',
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSave = () => {
    onSaveReport(result);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-5xl mx-auto pb-12 overflow-x-hidden"
    >
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button
          onClick={onReset}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>New Verification</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {saved ? <Check className="w-4 h-4 text-emerald-400" /> : <FileText className="w-4 h-4" />}
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            <Download className="w-4 h-4" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* Main Results Card */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl space-y-6">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500" />

        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 pb-6 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-mono text-cyan-400 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30">
                {result.analysisId}
              </span>
              <span className="text-xs font-mono text-slate-400">
                {new Date(result.timestamp).toLocaleString()}
              </span>
              <span className="text-xs font-mono text-purple-400 uppercase">
                [{result.contentType.toUpperCase()}]
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Fact Verification Verdict</h2>
          </div>

          <div className={`px-5 py-3.5 rounded-2xl border ${meta.bg} flex items-center gap-3`}>
            <BadgeIcon className="w-6 h-6 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider opacity-80">Verdict</div>
              <div className="text-lg font-black tracking-wider">{result.verificationCategory}</div>
            </div>
          </div>
        </div>

        {/* Submitted Input */}
        {result.rawInput && (
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              Submitted Statement / Content
            </div>
            <p className="text-sm text-slate-200 leading-relaxed break-words">{result.rawInput}</p>
          </div>
        )}

        {/* Answer Percentage Breakdown */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
              Answer Percentage Breakdown
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Model estimate • Risk Level:{' '}
              <strong
                className={
                  result.riskLevel === 'HIGH'
                    ? 'text-rose-400'
                    : result.riskLevel === 'MEDIUM'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }
              >
                {result.riskLevel}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono text-emerald-300/80 uppercase">True / Accurate</div>
                <div className="text-xs text-slate-400 mt-0.5">Estimated likelihood supported by facts</div>
              </div>
              <div className="text-3xl font-black font-mono text-emerald-400">{truePct}%</div>
            </div>

            <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono text-rose-300/80 uppercase">False / Inaccurate</div>
                <div className="text-xs text-slate-400 mt-0.5">Estimated likelihood wrong or misleading</div>
              </div>
              <div className="text-3xl font-black font-mono text-rose-400">{falsePct}%</div>
            </div>
          </div>

          {/* Dual Percentage Bar */}
          <div className="w-full h-3.5 rounded-full bg-slate-900 overflow-hidden flex border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
              style={{ width: `${truePct}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-700"
              style={{ width: `${falsePct}%` }}
            />
          </div>

          {result.confidenceExplanation && (
            <p className="text-xs text-slate-400 leading-relaxed flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>{result.confidenceExplanation}</span>
            </p>
          )}
        </div>

        {/* Dedicated Why It Is Wrong / Explanation Section */}
        <div className={`border rounded-2xl p-6 space-y-4 ${meta.panel}`}>
          <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${meta.headingColor}`}>
            <BadgeIcon className="w-5 h-5 shrink-0" />
            <span>{meta.reasonTitle}</span>
          </h3>
          <p className="text-sm text-slate-100 leading-relaxed">{whyText}</p>

          {result.correctedFact && (
            <div className="bg-emerald-950/60 border border-emerald-500/30 rounded-xl p-4">
              <div className="text-[11px] font-mono text-emerald-400 uppercase tracking-wider mb-1">
                Corrected / Verified Fact
              </div>
              <p className="text-sm text-emerald-100 leading-relaxed">{result.correctedFact}</p>
            </div>
          )}

          {result.suspiciousSentences && result.suspiciousSentences.length > 0 && (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-mono text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Flagged / Problematic Phrases</span>
              </div>
              <ul className="space-y-1.5">
                {result.suspiciousSentences.map((phrase, idx) => (
                  <li key={idx} className="text-xs text-rose-200 flex items-start gap-2">
                    <span className="text-rose-400 mt-0.5">•</span>
                    <span>{phrase}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-6">
          <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
            Fact Assessment Summary
          </h4>
          <p className="text-sm text-slate-200 leading-relaxed">{result.summary}</p>
        </div>

        {/* Extracted Claims & Veracity Breakdown */}
        {result.extractedClaims && result.extractedClaims.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Claim-by-Claim Breakdown</span>
            </h3>
            <div className="space-y-3">
              {result.extractedClaims.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm text-slate-200 flex-1">
                      <span className="text-cyan-400 font-mono mr-2">#{idx + 1}</span>
                      {item.claim}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono px-3 py-1 rounded-lg border bg-slate-900 border-slate-800 text-slate-200">
                        {item.veracity}
                      </span>
                      <span className="text-xs font-mono font-bold text-cyan-400">{item.confidence}%</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.veracity === 'TRUE'
                          ? 'bg-emerald-400'
                          : item.veracity === 'FALSE'
                            ? 'bg-rose-400'
                            : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, item.confidence))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Detailed AI Explanation */}
        {result.aiExplanation && result.aiExplanation !== result.whyItIsWrong && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
            <h4 className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">
              Detailed Evidence-Based Explanation
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">{result.aiExplanation}</p>
          </div>
        )}

        {/* Limitations & Uncertainty */}
        {result.limitations && (
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5">
            <h4 className="text-xs font-mono text-amber-400 uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>Limitations & Uncertainty</span>
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">{result.limitations}</p>
          </div>
        )}

        {/* Supporting Evidence */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-purple-400" />
            <span>Supporting Evidence & Sources</span>
          </h3>
          {result.evidenceAndReferences && result.evidenceAndReferences.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.evidenceAndReferences.map((ref, idx) => (
                <a
                  key={idx}
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-4 transition-all group flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-cyan-300 transition-colors mb-1">
                      {ref.title}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">{ref.url}</div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[10px] font-mono text-emerald-400">
                    <span>Source note: {ref.credibility}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 text-xs text-slate-400">
              No verified external source links were returned for this analysis. Cross-check with official institutions or primary publications.
            </div>
          )}
        </div>

        {/* Recommendations */}
        {result.recommendations && result.recommendations.length > 0 && (
          <div>
            <h4 className="text-xs font-mono text-purple-400 uppercase tracking-wider mb-3">
              Verification Recommendations
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-xs text-slate-300 flex items-center gap-2.5"
                >
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
