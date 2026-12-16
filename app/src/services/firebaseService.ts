import { Platform } from 'react-native';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Analytics, getAnalytics, isSupported, logEvent } from 'firebase/analytics';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User
} from 'firebase/auth';
import {
  collection,
  doc,
  Firestore,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { firebaseConfig } from '../config/firebaseConfig';
import type {
  ChecklistItem,
  IncidentRecord,
  ScanRecord,
  TransactionAssessment
} from './apiClient';

const sdkConfig = {
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
  measurementId: firebaseConfig.measurementId
};

export const firebaseApp: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(sdkConfig);

export const firebaseAuth: Auth = getAuth(firebaseApp);
export const firebaseDb: Firestore = getFirestore(firebaseApp);
export const firebaseStorage = getStorage(firebaseApp);
export const firebaseFunctions = getFunctions(firebaseApp, 'asia-south1');

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
}

let analyticsPromise: Promise<Analytics | null> | null = null;

export function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (Platform.OS !== 'web') {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
      .catch(() => null);
  }
  return analyticsPromise;
}

export async function trackFirebaseEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  try {
    const analytics = await getFirebaseAnalytics();
    if (analytics) {
      logEvent(analytics, eventName, params);
    }
  } catch (_err) {
    // Analytics must never block app flows
  }
}

let registrationInProgress = false;

export function isRegistrationInProgress(): boolean {
  return registrationInProgress;
}

export function subscribeAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(firebaseAuth, callback);
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code || '';
  if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
    return 'Enable this sign-in provider in Firebase Console -> Authentication -> Sign-in method (Email/Password or Anonymous).';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  return err instanceof Error ? err.message : 'Firebase authentication failed';
}

const FIRESTORE_TIMEOUT_MS = 900;
let firestoreBackoffUntil = 0;

function isFirestoreCoolingDown(): boolean {
  return Date.now() < firestoreBackoffUntil;
}

function markFirestoreHealthy() {
  firestoreBackoffUntil = 0;
}

function markFirestoreDegraded() {
  firestoreBackoffUntil = Date.now() + 25000;
}

function withTimeout<T>(promise: Promise<T>, ms = FIRESTORE_TIMEOUT_MS, label = 'Request timed out'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      markFirestoreDegraded();
      reject(new Error(label));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        markFirestoreHealthy();
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        markFirestoreDegraded();
        reject(err);
      });
  });
}

export async function checkFirebaseConnection(): Promise<{
  connected: boolean;
  projectId: string;
  code: string;
  message: string;
}> {
  markFirestoreHealthy();
  try {
    await withTimeout(
      getDocs(query(collection(firebaseDb, 'upi_scans'), limit(1))),
      1500,
      'Firestore server check timed out'
    );
    return {
      connected: true,
      projectId: firebaseConfig.projectId,
      code: 'ok',
      message: `Connected to Firestore (${firebaseConfig.projectId})`
    };
  } catch (err) {
    const code = (err as { code?: string } | null)?.code || 'unknown';
    const rawMsg = err instanceof Error ? err.message : 'Firestore connection failed';
    const message =
      code === 'permission-denied' || rawMsg.includes('PERMISSION_DENIED')
        ? 'Firestore permission denied — create Cloud Firestore in Firebase Console (safe-trasactions) and allow reads/writes.'
        : rawMsg;
    return {
      connected: false,
      projectId: firebaseConfig.projectId,
      code,
      message
    };
  }
}

export async function ensureUserProfile(user: User, displayName?: string): Promise<UserProfile | null> {
  try {
    const userRef = doc(firebaseDb, 'users', user.uid);
    const snap = await withTimeout(getDoc(userRef), FIRESTORE_TIMEOUT_MS, 'Profile fetch timed out').catch(() => null);
    if (snap && snap.exists()) {
      void setDoc(
        userRef,
        stripUndefined({
          email: user.email || snap.data().email || '',
          platform: Platform.OS,
          lastLoginAt: serverTimestamp()
        }),
        { merge: true }
      ).catch(() => null);
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: displayName?.trim() || user.displayName || (user.isAnonymous ? 'Guest User' : 'UPI Shield User'),
      role: 'user'
    };
    await withTimeout(
      setDoc(userRef, {
        ...profile,
        platform: Platform.OS,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp()
      }),
      FIRESTORE_TIMEOUT_MS,
      'Profile write timed out'
    ).catch(() => null);
    return profile;
  } catch (_err) {
    return null;
  }
}

export async function syncUserPreferencesToFirestore(
  preferences: Record<string, unknown>
): Promise<SyncOutcome<void>> {
  const current = firebaseAuth.currentUser;
  if (!current) {
    return { ok: false, error: 'Sign in to sync preferences to Firestore' };
  }
  try {
    await withTimeout(
      setDoc(
        doc(firebaseDb, 'users', current.uid),
        stripUndefined({
          preferences,
          updatedAt: serverTimestamp()
        }),
        { merge: true }
      ),
      FIRESTORE_TIMEOUT_MS,
      'Firestore preference sync timed out'
    );
    return { ok: true, docPath: `users/${current.uid}` };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, 'Preference sync failed') };
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await withTimeout(getDoc(doc(firebaseDb, 'users', uid)), FIRESTORE_TIMEOUT_MS, 'Profile timed out');
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (_err) {
    return null;
  }
}

export async function uploadEvidenceFile(file: File): Promise<{
  ok: boolean;
  url?: string;
  path?: string;
  fileName?: string;
  error?: string;
}> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    return {
      ok: false,
      error: 'Please sign in via Firebase & API before uploading evidence to Cloud Storage.'
    };
  }
  if (file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
    return { ok: false, error: 'Only image or PDF files are allowed.' };
  }
  if (file.size >= 5 * 1024 * 1024) {
    return { ok: false, error: 'Evidence file must be smaller than 5 MB.' };
  }
  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `user-files/${user.uid}/${Date.now()}-${safeName}`;
    const fileRef = ref(firebaseStorage, storagePath);
    await uploadBytes(fileRef, file, { contentType: file.type });
    const url = await getDownloadURL(fileRef);
    await trackFirebaseEvent('evidence_uploaded', { contentType: file.type });
    return { ok: true, url, path: storagePath, fileName: file.name };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Firebase Storage upload failed'
    };
  }
}

export async function signInWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  void ensureUserProfile(cred.user);
  void trackFirebaseEvent('login', { method: 'email' });
  return cred.user;
}

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
  registrationInProgress = true;
  try {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
    if (displayName && displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await ensureUserProfile(cred.user, displayName);
    void trackFirebaseEvent('sign_up', { method: 'email' });
    await signOut(firebaseAuth);
    return cred.user;
  } finally {
    registrationInProgress = false;
  }
}

export async function signInGuest() {
  const cred = await signInAnonymously(firebaseAuth);
  void ensureUserProfile(cred.user, 'Guest User');
  void trackFirebaseEvent('login', { method: 'anonymous' });
  return cred.user;
}

export async function signOutUser() {
  await signOut(firebaseAuth);
}

export interface SyncOutcome<T = unknown> {
  ok: boolean;
  data?: T;
  docPath?: string;
  error?: string;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return value;
}

function formatFirestoreError(err: unknown, fallback: string): string {
  const code = (err as { code?: string } | null)?.code || '';
  const msg = err instanceof Error ? err.message : fallback;
  if (
    code === 'permission-denied' ||
    code === 'unavailable' ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('Failed to get document')
  ) {
    return 'Firestore sync pending (check Firebase Console rules/connection)';
  }
  return msg;
}
function getUid(): string {
  return firebaseAuth.currentUser?.uid || 'public';
}

export async function syncScanToFirestore(record: ScanRecord): Promise<SyncOutcome<ScanRecord>> {
  const docPath = `upi_scans/${record.id}`;
  try {
    await withTimeout(
      setDoc(
        doc(firebaseDb, 'upi_scans', record.id),
        stripUndefined({
          ...record,
          ownerUid: getUid(),
          platform: Platform.OS,
          syncedAt: new Date().toISOString()
        })
      ),
      FIRESTORE_TIMEOUT_MS,
      'Queued offline — will sync to Firestore when online'
    );
    if (firebaseAuth.currentUser) {
      void setDoc(
        doc(firebaseDb, 'assessments', record.id),
        stripUndefined({
          uid: firebaseAuth.currentUser.uid,
          type: record.inputType || 'URL',
          inputSummary: record.input.slice(0, 250),
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: (record.findings || []).map((f) => f.message),
          indicators: record.threatCategories || [],
          parsedDetails: record.parsed || null,
          uploadedMeta: record.uploadedMeta || null,
          recommendedAction: record.recommendedAction || null,
          createdAt: serverTimestamp()
        })
      ).catch(() => null);
    }
    void trackFirebaseEvent('upi_scan_completed', {
      riskLevel: record.riskLevel,
      riskScore: record.riskScore
    });
    return { ok: true, data: record, docPath };
  } catch (err) {
    return {
      ok: false,
      docPath,
      error: err instanceof Error ? err.message : 'Firestore scan sync pending'
    };
  }
}

export async function listScansFromFirestore(): Promise<SyncOutcome<ScanRecord[]>> {
  if (isFirestoreCoolingDown()) {
    return { ok: false, error: 'Firestore sync pending (offline cache active)' };
  }
  try {
    const q = query(collection(firebaseDb, 'upi_scans'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await withTimeout(getDocs(q), FIRESTORE_TIMEOUT_MS, 'Firestore scan read timed out');
    const items = snap.docs.map((d) => d.data() as ScanRecord);
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, 'Firestore read failed') };
  }
}

export async function syncAssessmentToFirestore(
  record: TransactionAssessment
): Promise<SyncOutcome<TransactionAssessment>> {
  const docPath = `tx_assessments/${record.id}`;
  try {
    await withTimeout(
      setDoc(
        doc(firebaseDb, 'tx_assessments', record.id),
        stripUndefined({
          ...record,
          ownerUid: getUid(),
          platform: Platform.OS,
          syncedAt: new Date().toISOString()
        })
      ),
      FIRESTORE_TIMEOUT_MS,
      'Queued offline — will sync to Firestore when online'
    );
    if (firebaseAuth.currentUser) {
      void setDoc(
        doc(firebaseDb, 'assessments', record.id),
        stripUndefined({
          uid: firebaseAuth.currentUser.uid,
          type: 'TRANSACTION',
          inputSummary: `${record.payeeVpa} (Rs ${record.amount})`,
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: record.explanation || record.flags || [],
          indicators: record.flags || [],
          recommendation: record.recommendation,
          protectionScore: record.protectionScore,
          createdAt: serverTimestamp()
        })
      ).catch(() => null);
    }
    void trackFirebaseEvent('tx_risk_assessed', {
      riskLevel: record.riskLevel,
      riskScore: record.riskScore
    });
    return { ok: true, data: record, docPath };
  } catch (err) {
    return {
      ok: false,
      docPath,
      error: err instanceof Error ? err.message : 'Firestore assessment sync pending'
    };
  }
}

export async function listAssessmentsFromFirestore(): Promise<SyncOutcome<TransactionAssessment[]>> {
  if (isFirestoreCoolingDown()) {
    return { ok: false, error: 'Firestore sync pending (offline cache active)' };
  }
  try {
    const q = query(
      collection(firebaseDb, 'tx_assessments'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await withTimeout(getDocs(q), FIRESTORE_TIMEOUT_MS, 'Firestore assessment read timed out');
    const items = snap.docs.map((d) => d.data() as TransactionAssessment);
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, 'Firestore read failed') };
  }
}

export async function syncIncidentToFirestore(
  record: IncidentRecord
): Promise<SyncOutcome<IncidentRecord>> {
  const docPath = `incidents/${record.id}`;
  try {
    await withTimeout(
      setDoc(
        doc(firebaseDb, 'incidents', record.id),
        stripUndefined({
          ...record,
          ownerUid: getUid(),
          platform: Platform.OS,
          syncedAt: new Date().toISOString()
        })
      ),
      FIRESTORE_TIMEOUT_MS,
      'Queued offline — will sync to Firestore when online'
    );
    void trackFirebaseEvent('incident_reported', { severity: record.severity });
    return { ok: true, data: record, docPath };
  } catch (err) {
    return {
      ok: false,
      docPath,
      error: err instanceof Error ? err.message : 'Firestore incident sync pending'
    };
  }
}

export async function listIncidentsFromFirestore(): Promise<SyncOutcome<IncidentRecord[]>> {
  if (isFirestoreCoolingDown()) {
    return { ok: false, error: 'Firestore sync pending (offline cache active)' };
  }
  try {
    const q = query(collection(firebaseDb, 'incidents'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await withTimeout(getDocs(q), FIRESTORE_TIMEOUT_MS, 'Firestore incident read timed out');
    const items = snap.docs.map((d) => d.data() as IncidentRecord);
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, 'Firestore read failed') };
  }
}

export async function updateIncidentStatusInFirestore(
  id: string,
  status: string
): Promise<SyncOutcome<void>> {
  try {
    await withTimeout(
      updateDoc(doc(firebaseDb, 'incidents', id), {
        status,
        updatedAt: new Date().toISOString()
      }),
      FIRESTORE_TIMEOUT_MS,
      'Firestore update timed out'
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Firestore status update failed'
    };
  }
}

export async function syncChecklistToFirestore(
  checklist: ChecklistItem[]
): Promise<SyncOutcome<ChecklistItem[]>> {
  try {
    await withTimeout(
      setDoc(doc(firebaseDb, 'user_checklists', getUid()), {
        checklist,
        updatedAt: new Date().toISOString()
      }),
      FIRESTORE_TIMEOUT_MS,
      'Checklist sync timed out'
    );
    return { ok: true, data: checklist };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Firestore checklist sync failed'
    };
  }
}

export async function fetchChecklistFromFirestore(): Promise<SyncOutcome<ChecklistItem[] | null>> {
  if (isFirestoreCoolingDown()) {
    return { ok: false, error: 'Firestore sync pending (offline cache active)' };
  }
  try {
    const snap = await withTimeout(
      getDoc(doc(firebaseDb, 'user_checklists', getUid())),
      FIRESTORE_TIMEOUT_MS,
      'Checklist read timed out'
    );
    if (!snap.exists()) {
      return { ok: true, data: null };
    }
    const payload = snap.data();
    return { ok: true, data: Array.isArray(payload?.checklist) ? payload.checklist : null };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, 'Firestore read failed') };
  }
}

export interface CloudAssessmentResponse {
  id: string;
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  reasons: string[];
  recommendation?: string;
}

export async function callCloudAnalyzeUrl(url: string): Promise<SyncOutcome<CloudAssessmentResponse>> {
  try {
    const fn = httpsCallable<{ url: string }, CloudAssessmentResponse>(firebaseFunctions, 'analyzeUrl');
    const res = await fn({ url });
    return { ok: true, data: res.data, docPath: `assessments/${res.data.id}` };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Cloud Function analyzeUrl unavailable'
    };
  }
}

export async function callCloudAnalyzeUpiArtifact(
  input: string
): Promise<SyncOutcome<CloudAssessmentResponse>> {
  try {
    const fn = httpsCallable<{ input: string }, CloudAssessmentResponse>(
      firebaseFunctions,
      'analyzeUpiArtifact'
    );
    const res = await fn({ input });
    return { ok: true, data: res.data, docPath: `assessments/${res.data.id}` };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Cloud Function analyzeUpiArtifact unavailable'
    };
  }
}

export async function callCloudAnalyzeTransaction(payload: {
  amount: number;
  isNewPayee?: boolean;
  urgentRequest?: boolean;
  unknownContact?: boolean;
  otpRequested?: boolean;
  screenShareActive?: boolean;
}): Promise<SyncOutcome<CloudAssessmentResponse>> {
  try {
    const fn = httpsCallable<typeof payload, CloudAssessmentResponse>(
      firebaseFunctions,
      'analyzeTransaction'
    );
    const res = await fn(payload);
    return { ok: true, data: res.data, docPath: `assessments/${res.data.id}` };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Cloud Function analyzeTransaction unavailable'
    };
  }
}
