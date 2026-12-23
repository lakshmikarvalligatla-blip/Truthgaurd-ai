import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AnalysisResult } from '../types';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Ensure persistent secure local browser session managed by Firebase Auth SDK
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback silently if browser restricts storage persistence
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Startup Firestore connectivity check (required by firebase-integration-rpc)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation helpers synchronized verbatim with firebase-blueprint.json & firestore.rules
function clampStr(value: unknown, maxLen: number): string {
  const s = typeof value === 'string' ? value : value == null ? '' : String(value);
  return s.slice(0, maxLen);
}

function clampPct(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function sanitizeId(value: string, fallbackPrefix: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

export function getAuthProviderId(user: User): 'google.com' | 'password' {
  const hasGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google.com' : 'password';
}

export function sanitizeAnalysisForFirestore(result: AnalysisResult, ownerId: string) {
  const safeAnalysisId = sanitizeId(result.analysisId || `TRUTH-${Date.now()}`, 'TRUTH');
  const contentType = ['text', 'image', 'video', 'audio', 'url'].includes(result.contentType)
    ? result.contentType
    : 'text';
  const verificationCategory = ['TRUE', 'FALSE', 'MISLEADING', 'UNVERIFIED', 'OUTDATED'].includes(
    result.verificationCategory
  )
    ? result.verificationCategory
    : 'UNVERIFIED';
  const riskLevel = ['LOW', 'MEDIUM', 'HIGH'].includes(result.riskLevel) ? result.riskLevel : 'MEDIUM';

  const credibilityScore = clampPct(result.credibilityScore);
  const truePercentage =
    result.truePercentage !== undefined ? clampPct(result.truePercentage) : credibilityScore;
  const falsePercentage =
    result.falsePercentage !== undefined ? clampPct(result.falsePercentage) : 100 - truePercentage;

  const extractedClaims = Array.isArray(result.extractedClaims)
    ? result.extractedClaims.slice(0, 20).map((c) => ({
        claim: clampStr(c?.claim, 500),
        veracity: clampStr(c?.veracity || verificationCategory, 40),
        confidence: clampPct(c?.confidence ?? credibilityScore),
      }))
    : [];

  const suspiciousSentences = Array.isArray(result.suspiciousSentences)
    ? result.suspiciousSentences.slice(0, 20).map((s) => clampStr(s, 1000))
    : [];

  const evidenceAndReferences = Array.isArray(result.evidenceAndReferences)
    ? result.evidenceAndReferences.slice(0, 20).map((e) => ({
        title: clampStr(e?.title, 300),
        url: clampStr(e?.url, 1000),
        credibility: clampStr(e?.credibility, 200),
      }))
    : [];

  const recommendations = Array.isArray(result.recommendations)
    ? result.recommendations.slice(0, 15).map((r) => clampStr(r, 1000))
    : [];

  return {
    ownerId: clampStr(ownerId, 128),
    analysisId: safeAnalysisId,
    contentType,
    credibilityScore,
    truePercentage,
    falsePercentage,
    verificationCategory,
    riskLevel,
    summary: clampStr(result.summary, 1000),
    whyItIsWrong: clampStr(result.whyItIsWrong, 4000),
    correctedFact: clampStr(result.correctedFact, 2000),
    confidenceExplanation: clampStr(result.confidenceExplanation, 2000),
    limitations: clampStr(result.limitations, 2000),
    extractedClaims,
    suspiciousSentences,
    evidenceAndReferences,
    aiExplanation: clampStr(result.aiExplanation, 6000),
    recommendations,
    rawInput: clampStr(result.rawInput, 2000),
    timestamp: clampStr(result.timestamp || new Date().toISOString(), 40),
  };
}

// --- Authentication Operations ---

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(displayName: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim().slice(0, 120) });
  }
  await sendEmailVerification(credential.user).catch(() => {
    // Verification email delivery issues shouldn't crash account creation
  });
  return credential;
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('No signed-in user found.');
  await sendEmailVerification(auth.currentUser);
}

export async function sendPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser() {
  return signOut(auth);
}

export async function getFreshIdToken(forceRefresh = false): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}

// --- Firestore User Profile Operations ---

export async function syncUserProfile(user: User): Promise<{
  displayName: string;
  photoURL: string;
  createdAt: string;
} | null> {
  if (!user.emailVerified) {
    // Firestore rules require email_verified == true for writes
    return null;
  }
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = clampStr(
    user.displayName || user.email?.split('@')[0] || 'Truth AI User',
    120
  );
  const safePhotoURL = clampStr(user.photoURL || '', 1000);
  const safeEmail = clampStr(user.email || '', 320);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        photoURL: safePhotoURL,
        authProvider: getAuthProviderId(user),
        role: 'USER',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        displayName: safeDisplayName,
        photoURL: safePhotoURL,
        createdAt: user.metadata.creationTime || new Date().toISOString(),
      };
    }

    const existingData = snap.data();
    const createdAtIso =
      existingData?.createdAt && typeof existingData.createdAt.toDate === 'function'
        ? existingData.createdAt.toDate().toISOString()
        : user.metadata.creationTime || new Date().toISOString();

    return {
      displayName: clampStr(existingData?.displayName || safeDisplayName, 120),
      photoURL: clampStr(existingData?.photoURL ?? safePhotoURL, 1000),
      createdAt: createdAtIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInfo(
  uid: string,
  updates: { displayName: string; photoURL?: string }
) {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Please verify your email address before updating your profile.');
  }
  const safeDisplayName = clampStr(updates.displayName.trim(), 120);
  if (!safeDisplayName) throw new Error('Display name cannot be empty.');
  const safePhotoURL = clampStr((updates.photoURL ?? auth.currentUser.photoURL ?? '').trim(), 1000);

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: safeDisplayName,
      photoURL: safePhotoURL,
      updatedAt: serverTimestamp(),
    });
    await updateProfile(auth.currentUser, {
      displayName: safeDisplayName,
      photoURL: safePhotoURL || null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Firestore Analyses & Saved Reports Operations ---

function docDataToAnalysisResult(data: Record<string, any>): AnalysisResult {
  return {
    success: true,
    analysisId: String(data.analysisId || ''),
    timestamp: String(data.timestamp || new Date().toISOString()),
    contentType: data.contentType || 'text',
    credibilityScore: Number(data.credibilityScore ?? 0),
    truePercentage: Number(data.truePercentage ?? data.credibilityScore ?? 0),
    falsePercentage: Number(data.falsePercentage ?? 100 - Number(data.credibilityScore ?? 0)),
    verificationCategory: data.verificationCategory || 'UNVERIFIED',
    riskLevel: data.riskLevel || 'MEDIUM',
    summary: String(data.summary || ''),
    whyItIsWrong: String(data.whyItIsWrong || ''),
    correctedFact: String(data.correctedFact || ''),
    confidenceExplanation: String(data.confidenceExplanation || ''),
    limitations: String(data.limitations || ''),
    extractedClaims: Array.isArray(data.extractedClaims) ? data.extractedClaims : [],
    suspiciousSentences: Array.isArray(data.suspiciousSentences) ? data.suspiciousSentences : [],
    evidenceAndReferences: Array.isArray(data.evidenceAndReferences) ? data.evidenceAndReferences : [],
    aiExplanation: String(data.aiExplanation || ''),
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    rawInput: String(data.rawInput || ''),
  };
}

export async function loadUserAnalyses(uid: string): Promise<AnalysisResult[]> {
  const path = `users/${uid}/analyses`;
  try {
    const q = query(collection(db, 'users', uid, 'analyses'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToAnalysisResult(d.data()))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserAnalysis(uid: string, result: AnalysisResult): Promise<AnalysisResult> {
  if (!auth.currentUser?.emailVerified) {
    return result;
  }
  const clean = sanitizeAnalysisForFirestore(result, uid);
  const path = `users/${uid}/analyses/${clean.analysisId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'analyses', clean.analysisId), {
      ...clean,
      createdAt: serverTimestamp(),
    });
    return { ...result, analysisId: clean.analysisId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserAnalysis(uid: string, analysisId: string): Promise<void> {
  const safeId = sanitizeId(analysisId, 'TRUTH');
  const path = `users/${uid}/analyses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'analyses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserAnalyses(uid: string): Promise<void> {
  const path = `users/${uid}/analyses`;
  try {
    const q = query(collection(db, 'users', uid, 'analyses'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserSavedReports(uid: string): Promise<AnalysisResult[]> {
  const path = `users/${uid}/savedReports`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedReports'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docDataToAnalysisResult(d.data()))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserReport(uid: string, result: AnalysisResult): Promise<void> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Please verify your email address to save reports to your cloud account.');
  }
  const clean = sanitizeAnalysisForFirestore(result, uid);
  const path = `users/${uid}/savedReports/${clean.analysisId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedReports', clean.analysisId), {
      ...clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearUserSavedReports(uid: string): Promise<void> {
  const path = `users/${uid}/savedReports`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedReports'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Firestore User Preferences Operations ---

export interface UserPreferences {
  strictness: 'balanced' | 'strict' | 'lenient';
  autoReport: boolean;
}

export async function loadUserPreferences(uid: string): Promise<UserPreferences> {
  const path = `users/${uid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'preferences', 'settings'));
    if (!snap.exists()) {
      return { strictness: 'balanced', autoReport: true };
    }
    const data = snap.data();
    const strictness = ['balanced', 'strict', 'lenient'].includes(data?.strictness)
      ? (data.strictness as UserPreferences['strictness'])
      : 'balanced';
    return {
      strictness,
      autoReport: typeof data?.autoReport === 'boolean' ? data.autoReport : true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(uid: string, prefs: UserPreferences): Promise<void> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Please verify your email address to save preferences to your account.');
  }
  const path = `users/${uid}/preferences/settings`;
  try {
    await setDoc(doc(db, 'users', uid, 'preferences', 'settings'), {
      ownerId: uid,
      strictness: prefs.strictness,
      autoReport: Boolean(prefs.autoReport),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
