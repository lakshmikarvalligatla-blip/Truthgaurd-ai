import React from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, 
  Image as ImageIcon, 
  Video, 
  Mic, 
  Globe, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowUpRight,
  Sparkles,
  Activity,
  XCircle,
  HelpCircle,
  Box
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { UserProfile, AnalysisResult, ActiveTab } from '../types';

interface DashboardProps {
  user: UserProfile;
  analyses: AnalysisResult[];
  setActiveTab: (tab: ActiveTab) => void;
  onSelectAnalysis: (result: AnalysisResult) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, analyses, setActiveTab, onSelectAnalysis }) => {
  const totalAnalyses = analyses.length;
  const trueCount = analyses.filter(a => a.verificationCategory === 'TRUE').length;
  const falseCount = analyses.filter(a => a.verificationCategory === 'FALSE').length;
  const misleadingCount = analyses.filter(a => a.verificationCategory === 'MISLEADING').length;
  const unverifiedCount = analyses.filter(a => a.verificationCategory === 'UNVERIFIED' || a.verificationCategory === 'OUTDATED').length;

  const chartData = analyses.length > 0 ? analyses.slice(0, 7).map((item, idx) => ({
    name: `Test #${idx + 1}`,
    score: item.credibilityScore
  })) : [
    { name: 'No data', score: 0 }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 overflow-x-hidden">
      {/* Welcome Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {user.photoURL ? (
              <img 
                src={user.photoURL} 
                alt={user.displayName} 
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-cyan-400/60 shadow-lg shadow-cyan-500/20 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/30 to-purple-500/30 border-2 border-cyan-400/60 flex items-center justify-center text-xl font-black text-cyan-200 shadow-lg shadow-cyan-500/20 shrink-0 uppercase">
                {user.displayName.slice(0, 2)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300">
                  Fact Verification Agent
                </span>
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Active
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">Welcome, {user.displayName}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Multimodal fact verification engine ready. Submit text, images, video, audio, or URLs to evaluate claims against credible evidence.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('showcase')}
              className="px-4 py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-cyan-300 font-semibold text-xs transition-all cursor-pointer flex items-center gap-2"
            >
              <Box className="w-4 h-4" />
              <span>3D Front View</span>
            </button>
            <button
              onClick={() => setActiveTab('text')}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 text-white font-semibold text-xs hover:opacity-90 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Verify Statement</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Actual Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase">Analyses Performed</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black font-mono text-white">{totalAnalyses}</div>
          <div className="text-[10px] text-slate-500 mt-1">Actual application records</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase">True Claims</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black font-mono text-emerald-400">{trueCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Verified factual accuracy</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase">False Claims</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-black font-mono text-rose-400">{falseCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Contradicted by evidence</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase">Misleading</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black font-mono text-amber-400">{misleadingCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Contextual distortion</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-slate-400 uppercase">Unverified / Other</span>
            <HelpCircle className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black font-mono text-purple-400">{unverifiedCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Insufficient evidence</div>
        </div>
      </div>

      {/* Multimodal Quick Launchers */}
      <div>
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Multimodal Verification Modules</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { id: 'text', title: 'Text Verification', desc: 'Articles & claims', icon: FileText, color: 'from-cyan-500 to-blue-600' },
            { id: 'image', title: 'Image Verification', desc: 'Forensics & AI-gen check', icon: ImageIcon, color: 'from-purple-500 to-indigo-600' },
            { id: 'video', title: 'Video Verification', desc: 'Deepfake analysis', icon: Video, color: 'from-emerald-500 to-teal-600' },
            { id: 'audio', title: 'Audio Verification', desc: 'Synthetic voice detection', icon: Mic, color: 'from-amber-500 to-orange-600' },
            { id: 'url', title: 'URL / News', desc: 'Source credibility check', icon: Globe, color: 'from-pink-500 to-rose-600' },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => setActiveTab(mod.id as ActiveTab)}
                className="bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-6 text-left transition-all duration-300 group cursor-pointer flex flex-col justify-between hover:shadow-lg hover:shadow-cyan-500/10"
              >
                <div>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${mod.color} flex items-center justify-center text-white mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors mb-1">{mod.title}</h4>
                  <p className="text-[11px] text-slate-400">{mod.desc}</p>
                </div>
                <div className="mt-6 flex items-center justify-between text-xs font-mono text-cyan-400">
                  <span>Launch</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Analytics & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Credibility Score Trends</h4>
              <p className="text-xs text-slate-400">Scores of recent verification sessions</p>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-800 text-cyan-400">Actual Ledger</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
                <Area type="monotone" dataKey="score" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorScore)" name="Credibility Score" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Analysis History */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Recent History</h4>
              <button onClick={() => setActiveTab('history')} className="text-xs text-cyan-400 hover:underline">View All</button>
            </div>

            {analyses.length === 0 ? (
              <div className="text-center py-16 text-slate-500 text-xs font-mono">
                No analyses recorded yet.<br/>Run a verification module to populate history.
              </div>
            ) : (
              <div className="space-y-3">
                {analyses.slice(0, 4).map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => onSelectAnalysis(item)}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-cyan-500/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-cyan-400 uppercase">{item.contentType}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        item.verificationCategory === 'TRUE' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                        item.verificationCategory === 'FALSE' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' :
                        'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}>
                        {item.verificationCategory}
                      </span>
                    </div>
                    <div className="text-xs text-slate-200 truncate font-medium group-hover:text-cyan-300">
                      {item.summary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Records Ledger</span>
            <span className="font-mono text-cyan-400">{analyses.length} Total</span>
          </div>
        </div>
      </div>
    </div>
  );
};
