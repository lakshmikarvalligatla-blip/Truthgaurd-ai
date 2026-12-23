import React from 'react';
import { History, FileBarChart, ExternalLink, Trash2 } from 'lucide-react';
import { AnalysisResult } from '../types';

interface HistoryReportsProps {
  analyses: AnalysisResult[];
  savedReports: AnalysisResult[];
  initialSubTab?: 'history' | 'reports';
  onSelectAnalysis: (result: AnalysisResult) => void;
  onClearHistory: () => void;
  onClearSaved?: () => void;
}

export const HistoryReports: React.FC<HistoryReportsProps> = ({
  analyses,
  savedReports,
  initialSubTab = 'history',
  onSelectAnalysis,
  onClearHistory,
  onClearSaved,
}) => {
  const [activeSubTab, setActiveSubTab] = React.useState<'history' | 'reports'>(initialSubTab);
  const [confirmClear, setConfirmClear] = React.useState(false);

  React.useEffect(() => {
    setActiveSubTab(initialSubTab);
    setConfirmClear(false);
  }, [initialSubTab]);

  const itemsToShow = activeSubTab === 'history' ? analyses : savedReports;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 to-purple-600" />
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              {activeSubTab === 'history' ? <History className="w-6 h-6" /> : <FileBarChart className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                {activeSubTab === 'history' ? 'Analysis History' : 'Saved Intelligence Reports'}
              </h2>
              <p className="text-xs text-slate-400">Review past multimodal verification sessions and archived reports.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => { setActiveSubTab('history'); setConfirmClear(false); }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeSubTab === 'history' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                History ({analyses.length})
              </button>
              <button
                onClick={() => { setActiveSubTab('reports'); setConfirmClear(false); }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeSubTab === 'reports' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Saved ({savedReports.length})
              </button>
            </div>

            {itemsToShow.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSubTab === 'history') onClearHistory();
                      else if (onClearSaved) onClearSaved();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )
            )}
          </div>
        </div>

        {itemsToShow.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-xs font-mono">
            No {activeSubTab === 'history' ? 'analysis history' : 'saved reports'} found.<br/>
            Perform verification in any module to record reports here.
          </div>
        ) : (
          <div className="space-y-3">
            {itemsToShow.map((item, idx) => (
              <div
                key={idx}
                onClick={() => onSelectAnalysis(item)}
                className="bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all cursor-pointer group"
              >
                <div>
                  <div className="flex items-center gap-3 mb-1.5">
                    <span className="text-[10px] font-mono text-cyan-400 px-2.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 uppercase">
                      {item.contentType}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      ID: {item.analysisId}
                    </span>
                  </div>
                  <div className="text-sm text-white font-medium group-hover:text-cyan-300 transition-colors">
                    {item.summary}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className={`text-xs font-mono px-3 py-1 rounded-xl border ${
                    item.credibilityScore >= 70 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  }`}>
                    Score: {item.credibilityScore}/100
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
