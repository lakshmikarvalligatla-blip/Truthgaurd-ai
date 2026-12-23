import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Lock,
  Mail,
  User,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { TruthCore3D } from './TruthCore3D';
import { CurtainReveal } from './CurtainReveal';
import {
  signInWithGooglePopup,
  signInWithEmail,
  registerWithEmail,
  sendPasswordReset,
} from '../lib/firebase';
import { formatAuthError } from '../lib/authErrors';

type LegalDoc = 'terms' | 'privacy' | null;
type AuthMode = 'signin' | 'signup' | 'forgot';

export const Login: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [curtainKey, setCurtainKey] = useState(0);
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null);

  const resetMessages = () => {
    setError('');
    setNotice('');
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setGoogleLoading(true);
    try {
      await signInWithGooglePopup();
      // onAuthStateChanged in App.tsx handles redirecting to the dashboard
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        await sendPasswordReset(trimmedEmail);
        setNotice(
          'If an account exists for that email, a password reset link has been sent. Please check your inbox.'
        );
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await registerWithEmail(name, trimmedEmail, password);
        setNotice(
          'Account created! Please check your email inbox to verify your address before saving cloud reports.'
        );
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030712] text-white grid grid-cols-1 lg:grid-cols-12 overflow-x-hidden relative">
      <CurtainReveal
        triggerKey={curtainKey}
        fullScreen
        autoOpenDelayMs={650}
        title="TRUTH AI"
        subtitle="Opening view..."
      />

      {/* Left 3D Front-Side Showcase */}
      <div className="relative lg:col-span-7 min-h-[320px] sm:min-h-[400px] lg:min-h-screen border-b lg:border-b-0 lg:border-r border-slate-900">
        <TruthCore3D />

        {/* Clean Top-Left Brand Overlay (no backdrop-blur over WebGL) */}
        <div className="absolute top-6 left-6 sm:top-8 sm:left-8 z-10 pointer-events-none max-w-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              TRUTH AI
            </span>
          </div>
          <p className="text-xs sm:text-sm text-cyan-200/85 font-medium tracking-wide">
            Detect the Fake. Verify the Facts. Protect the Truth.
          </p>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1.5 hidden sm:block">
            Multimodal fact verification for text, images, video, audio, and news URLs.
          </p>
        </div>

        {/* Replay Curtain Button (solid rgba surface, no backdrop-blur over WebGL) */}
        <button
          type="button"
          onClick={() => setCurtainKey((k) => k + 1)}
          className="absolute top-6 right-6 z-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0b1120]/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-[11px] font-semibold text-cyan-300 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Open Curtain</span>
        </button>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center px-5 py-8 sm:px-8 lg:px-10 bg-slate-950">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500" />

          {mode !== 'signin' && (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                resetMessages();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          )}

          <h1 className="text-2xl font-bold text-white mb-1.5">
            {mode === 'signin'
              ? 'Welcome to Truth AI'
              : mode === 'signup'
                ? 'Create Account'
                : 'Reset Password'}
          </h1>
          <p className="text-xs text-slate-400 mb-6">
            {mode === 'signin'
              ? 'Sign in securely to access multimodal fact verification and your private analysis history.'
              : mode === 'signup'
                ? 'Create your TRUTH AI account to save verification reports under your profile.'
                : 'Enter your registered email address and we will send you a password reset link.'}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{notice}</span>
            </div>
          )}

          {mode !== 'forgot' && (
            <>
              {/* Official-style Google Sign-In Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || submitting}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-70 text-[#1f1f1f] font-medium text-sm border border-[#747775]/40 flex items-center justify-center gap-3 transition-colors shadow-sm cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                <span>{googleLoading ? 'Opening Google...' : 'Continue with Google'}</span>
              </button>

              <div className="relative my-5 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-800" />
                </div>
                <span className="relative px-3 bg-slate-900 text-[11px] text-slate-500 uppercase tracking-wider">
                  or continue with email
                </span>
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 pl-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 pl-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        resetMessages();
                      }}
                      className="text-xs text-cyan-400 hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 pl-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 text-white font-semibold text-sm hover:opacity-90 disabled:opacity-60 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'signin'
                      ? 'Sign In'
                      : mode === 'signup'
                        ? 'Create Account'
                        : 'Send Reset Link'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                resetMessages();
              }}
              className="text-cyan-400 hover:underline font-semibold ml-1 cursor-pointer"
            >
              {mode === 'signup' ? 'Sign In' : 'Create Account'}
            </button>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800/80 text-center text-[11px] text-slate-500 leading-relaxed">
            By continuing, you agree to our{' '}
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="text-slate-300 hover:text-cyan-400 underline cursor-pointer"
            >
              Terms of Service
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="text-slate-300 hover:text-cyan-400 underline cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </div>
        </motion.div>

        <p className="text-center mt-5 text-[11px] text-slate-500 max-w-md">
          Drag the 3D shield to inspect it from any angle. Authentication is secured via Firebase.
        </p>
      </div>

      {/* Terms & Privacy Policy Modal */}
      {legalDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLegalDoc(null)}
        >
          <div
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              aria-label="Close"
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-lg font-bold text-white mb-4">
              {legalDoc === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
            </h2>

            {legalDoc === 'terms' ? (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  TRUTH AI provides automated, AI-assisted fact-checking and media analysis indicators for
                  informational purposes only. Outputs represent estimated assessments and should not be treated
                  as guaranteed proof, legal advice, or official certification.
                </p>
                <p>
                  Users agree to submit only content they are authorized to analyze and not to use this service
                  for harassment, defamation, or unlawful activity.
                </p>
                <p>
                  TRUTH AI is an independent application and is not endorsed, sponsored, or certified by Google.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  When you sign in with Google or email/password, Firebase Authentication handles your credentials
                  securely. TRUTH AI never stores your password in plain text.
                </p>
                <p>
                  We retrieve only your basic profile information (name, email address, and optional profile photo)
                  to create your account and isolate your saved analysis history under your unique user ID.
                </p>
                <p>
                  You can delete your analysis history or saved reports at any time from your dashboard, and sign
                  out securely at any time.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
