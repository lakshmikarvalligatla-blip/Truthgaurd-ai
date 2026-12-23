import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { ArrowLeft, Menu, Sparkles, Loader2, ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { TextVerification } from './components/TextVerification';
import { ImageVerification } from './components/ImageVerification';
import { VideoVerification } from './components/VideoVerification';
import { AudioVerification } from './components/AudioVerification';
import { UrlVerification } from './components/UrlVerification';
import { HistoryReports } from './components/HistoryReports';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { ScanningModal } from './components/ScanningModal';
import { AnalysisResults } from './components/AnalysisResults';
import { TruthCore3D } from './components/TruthCore3D';
import { CurtainReveal } from './components/CurtainReveal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  auth,
  getAuthProviderId,
  syncUserProfile,
  loadUserAnalyses,
  saveUserAnalysis,
  clearUserAnalyses,
  loadUserSavedReports,
  saveUserReport,
  clearUserSavedReports,
  resendVerificationEmail,
  signOutUser,
} from './lib/firebase';
import { UserProfile, AnalysisResult, ActiveTab } from './types';

const TAB_LABELS: Record<ActiveTab, string> = {
  dashboard: 'Dashboard',
  showcase: '3D Front View',
  text: 'Text Verification',
  image: 'Image Verification',
  video: 'Video Verification',
  audio: 'Audio Verification',
  url: 'URL / News',
  history: 'Analysis History',
  reports: 'Saved Reports',
  profile: 'User Profile',
  settings: 'System Settings',
};

function TruthAIApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [tabHistory, setTabHistory] = useState<ActiveTab[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningType, setScanningType] = useState('text');
  const [activeResult, setActiveResult] = useState<AnalysisResult | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showcaseCurtainKey, setShowcaseCurtainKey] = useState(0);
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [savedReports, setSavedReports] = useState<AnalysisResult[]>([]);
  const [syncNotice, setSyncNotice] = useState('');

  // Single authoritative Firebase Auth state listener & session gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (!fbUser) {
        setUser(null);
        setAnalyses([]);
        setSavedReports([]);
        setActiveResult(null);
        setTabHistory([]);
        setActiveTab('dashboard');
        setSyncNotice('');
        setAuthReady(true);
        return;
      }

      const providerId = getAuthProviderId(fbUser);
      const baseProfile: UserProfile = {
        uid: fbUser.uid,
        email: fbUser.email || '',
        displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Truth AI User',
        photoURL: fbUser.photoURL || undefined,
        role: 'USER',
        authProvider: providerId,
        emailVerified: fbUser.emailVerified,
        analysesCount: 0,
        verifiedCount: 0,
        misleadingCount: 0,
        suspiciousCount: 0,
        createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
      };
      setUser(baseProfile);
      setAuthReady(true);

      // Sync profile & load user-isolated Firestore records when email is verified
      if (fbUser.emailVerified) {
        try {
          const synced = await syncUserProfile(fbUser);
          if (synced) {
            setUser((prev) =>
              prev && prev.uid === fbUser.uid
                ? {
                    ...prev,
                    displayName: synced.displayName,
                    photoURL: synced.photoURL || undefined,
                    createdAt: synced.createdAt,
                    emailVerified: true,
                  }
                : prev
            );
          }

          const [userAnalyses, userReports] = await Promise.all([
            loadUserAnalyses(fbUser.uid),
            loadUserSavedReports(fbUser.uid),
          ]);
          setAnalyses(userAnalyses);
          setSavedReports(userReports);
          setSyncNotice('');
        } catch (err) {
          console.error('Failed to load user records from Firestore:', err);
          setSyncNotice('Unable to sync cloud history right now. Verify your connection or try refreshing.');
        }
      } else {
        setAnalyses([]);
        setSavedReports([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const navigateToTab = (tab: ActiveTab) => {
    if (tab !== activeTab) {
      setTabHistory((prev) => [...prev, activeTab]);
      setActiveTab(tab);
    }
    setActiveResult(null);
  };

  const handleBack = () => {
    if (activeResult) {
      setActiveResult(null);
      return;
    }
    if (tabHistory.length > 0) {
      const previousTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(previousTab);
      return;
    }
    if (activeTab !== 'dashboard') {
      setActiveTab('dashboard');
    }
  };

  const canGoBack = Boolean(activeResult) || tabHistory.length > 0 || activeTab !== 'dashboard';
  const backDestinationLabel = activeResult
    ? TAB_LABELS[activeTab]
    : tabHistory.length > 0
      ? TAB_LABELS[tabHistory[tabHistory.length - 1]]
      : 'Dashboard';

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleStartAnalysis = (type: string) => {
    setScanningType(type);
    setIsScanning(true);
  };

  const handleAnalysisComplete = async (result: AnalysisResult) => {
    setIsScanning(false);
    setActiveResult(result);
    setAnalyses((prev) => [result, ...prev]);

    if (user && firebaseUser?.emailVerified) {
      try {
        await saveUserAnalysis(user.uid, result);
        setSyncNotice('');
      } catch (err) {
        console.error('Failed to save analysis to Firestore:', err);
        setSyncNotice('Analysis completed, but cloud save failed. Please try again later.');
      }
    }
  };

  const handleSaveReport = async (result: AnalysisResult) => {
    if (savedReports.some((r) => r.analysisId === result.analysisId)) return;
    setSavedReports((prev) => [result, ...prev]);

    if (user && firebaseUser?.emailVerified) {
      try {
        await saveUserReport(user.uid, result);
        setSyncNotice('');
      } catch (err) {
        setSyncNotice(
          err instanceof Error ? err.message : 'Unable to save report to your cloud account.'
        );
      }
    }
  };

  const handleClearHistory = async () => {
    setAnalyses([]);
    if (user && firebaseUser?.emailVerified) {
      try {
        await clearUserAnalyses(user.uid);
      } catch (err) {
        console.error('Failed to clear history:', err);
        setSyncNotice('Unable to clear cloud history right now.');
      }
    }
  };

  const handleClearSaved = async () => {
    setSavedReports([]);
    if (user && firebaseUser?.emailVerified) {
      try {
        await clearUserSavedReports(user.uid);
      } catch (err) {
        console.error('Failed to clear saved reports:', err);
        setSyncNotice('Unable to clear saved reports right now.');
      }
    }
  };

  const handleRefreshVerificationStatus = async () => {
    if (!auth.currentUser) return;
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      if (refreshed.emailVerified) {
        window.location.reload();
      } else {
        setSyncNotice('Your email address is still unverified. Please click the link sent to your inbox.');
      }
    } catch {
      setSyncNotice('Unable to check verification status right now.');
    }
  };

  // Auth loading gate — prevents flashing private dashboard before Firebase responds
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#030712] text-white flex flex-col items-center justify-center gap-4 p-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg">
          <ShieldCheck className="w-7 h-7 text-white" />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  // Protected route gate: unauthenticated users only see Login
  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans selection:bg-cyan-500 selection:text-slate-950 overflow-x-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main View Area */}
      <main className="flex-1 min-h-screen overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 relative">
        {/* Background glowing gradients */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyan-600/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto">
          {/* Persistent Top Bar with Mobile Menu & Back Button */}
          <div className="flex items-center justify-between gap-3 bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 mb-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="p-2 rounded-xl bg-slate-950 text-cyan-400 border border-slate-800 hover:border-cyan-500/40 transition-colors cursor-pointer md:hidden shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              {canGoBack && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label={`Back to ${backDestinationLabel}`}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-200 hover:text-cyan-300 text-xs font-semibold transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 text-cyan-400" />
                  <span>Back</span>
                  <span className="hidden sm:inline text-slate-500 font-normal">
                    to {backDestinationLabel}
                  </span>
                </button>
              )}

              <div className="min-w-0 pl-1">
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  {activeResult ? 'Verification Report' : TAB_LABELS[activeTab]}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="font-extrabold text-xs tracking-tight bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent md:hidden">
                TRUTH AI
              </span>
            </div>
          </div>

          {user.emailVerified === false && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Please verify your email address ({user.email}) to sync your profile and analysis history across sessions.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    resendVerificationEmail()
                      .then(() => setSyncNotice('Verification email sent. Check your inbox.'))
                      .catch((err) =>
                        setSyncNotice(err instanceof Error ? err.message : 'Unable to send email.')
                      );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-semibold cursor-pointer"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerificationStatus}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Verified?</span>
                </button>
              </div>
            </div>
          )}

          {syncNotice && (
            <div className="mb-5 p-3.5 rounded-xl bg-slate-900 border border-cyan-500/30 text-cyan-200 text-xs flex items-center justify-between gap-3">
              <span>{syncNotice}</span>
              <button
                type="button"
                onClick={() => setSyncNotice('')}
                className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {isScanning && (
            <ScanningModal
              contentType={scanningType}
              onComplete={() => {}}
              onCancel={() => setIsScanning(false)}
            />
          )}

          {activeResult ? (
            <AnalysisResults
              result={activeResult}
              onReset={() => setActiveResult(null)}
              onSaveReport={handleSaveReport}
            />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <Dashboard
                  user={user}
                  analyses={analyses}
                  setActiveTab={navigateToTab}
                  onSelectAnalysis={setActiveResult}
                />
              )}
              {activeTab === 'showcase' && (
                <div className="relative h-[calc(100vh-140px)] min-h-[460px] rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
                  <TruthCore3D />
                  <CurtainReveal
                    triggerKey={showcaseCurtainKey}
                    autoOpenDelayMs={500}
                    title="TRUTH AI"
                    subtitle="Opening 3D View..."
                  />
                  <div className="absolute top-5 left-6 z-10 pointer-events-none max-w-xs">
                    <h2 className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                      TRUTH AI
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Interactive 3D Verification Core
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowcaseCurtainKey((k) => k + 1)}
                    className="absolute top-5 right-5 z-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0b1120]/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-[11px] font-semibold text-cyan-300 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Open Curtain</span>
                  </button>
                </div>
              )}
              {activeTab === 'text' && (
                <TextVerification
                  onStartAnalysis={handleStartAnalysis}
                  onAnalysisComplete={handleAnalysisComplete}
                  onAnalysisError={() => setIsScanning(false)}
                />
              )}
              {activeTab === 'image' && (
                <ImageVerification
                  onStartAnalysis={handleStartAnalysis}
                  onAnalysisComplete={handleAnalysisComplete}
                  onAnalysisError={() => setIsScanning(false)}
                />
              )}
              {activeTab === 'video' && (
                <VideoVerification
                  onStartAnalysis={handleStartAnalysis}
                  onAnalysisComplete={handleAnalysisComplete}
                  onAnalysisError={() => setIsScanning(false)}
                />
              )}
              {activeTab === 'audio' && (
                <AudioVerification
                  onStartAnalysis={handleStartAnalysis}
                  onAnalysisComplete={handleAnalysisComplete}
                  onAnalysisError={() => setIsScanning(false)}
                />
              )}
              {activeTab === 'url' && (
                <UrlVerification
                  onStartAnalysis={handleStartAnalysis}
                  onAnalysisComplete={handleAnalysisComplete}
                  onAnalysisError={() => setIsScanning(false)}
                />
              )}
              {activeTab === 'history' && (
                <HistoryReports
                  analyses={analyses}
                  savedReports={savedReports}
                  initialSubTab="history"
                  onSelectAnalysis={setActiveResult}
                  onClearHistory={handleClearHistory}
                  onClearSaved={handleClearSaved}
                />
              )}
              {activeTab === 'reports' && (
                <HistoryReports
                  analyses={analyses}
                  savedReports={savedReports}
                  initialSubTab="reports"
                  onSelectAnalysis={setActiveResult}
                  onClearHistory={handleClearHistory}
                  onClearSaved={handleClearSaved}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileView
                  user={user}
                  analyses={analyses}
                  onLogout={handleLogout}
                  onProfileUpdated={(displayName) =>
                    setUser((prev) => (prev ? { ...prev, displayName } : prev))
                  }
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView userId={user.uid} emailVerified={user.emailVerified !== false} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TruthAIApp />
    </ErrorBoundary>
  );
}
