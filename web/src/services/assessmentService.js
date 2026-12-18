import {
  auth,
  db,
  storage,
  functions,
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  ref,
  uploadBytes,
  getDownloadURL,
  httpsCallable,
  serverTimestamp
} from '../firebase/config';
import { onSnapshot } from 'firebase/firestore';
import {
  analyzeTransactionRuleEngine,
  analyzeUrlRuleEngine
} from '../utils/riskEngine';

const LOCAL_HISTORY_KEY = 'upi_shield_local_assessments_v1';
const FIRESTORE_TIMEOUT_MS = 4000;

function withTimeout(promise, ms = FIRESTORE_TIMEOUT_MS, label = 'Cloud request timed out') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(label));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function readLocalAssessmentsSnapshot(uid) {
  return readLocalHistory(uid || 'demo-local-user');
}

export function clearLocalAssessmentsSnapshot(uid) {
  try {
    if (!uid) {
      localStorage.removeItem(LOCAL_HISTORY_KEY);
      return;
    }
    const remaining = readLocalHistory(null).filter((item) => item.uid !== uid);
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(remaining));
  } catch {
    // ignore storage errors
  }
}

function readLocalHistory(uid) {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => !uid || item.uid === uid)
      : [];
  } catch {
    return [];
  }
}

function saveLocalAssessment(record) {
  try {
    const current = readLocalHistory(null).filter((item) => item.id !== record.id);
    const next = [record, ...current].slice(0, 120);
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function mapFirestoreDoc(d) {
  const data = d.data();
  return {
    id: d.id,
    uid: data.uid || '',
    userEmail: data.userEmail || '',
    platform: data.platform || 'cloud',
    type: data.type || 'URL',
    inputSummary: data.inputSummary || '',
    notes: data.notes || '',
    riskScore: Number(data.riskScore || 0),
    riskLevel: data.riskLevel || 'LOW',
    reasons: Array.isArray(data.reasons) ? data.reasons : [],
    indicators: Array.isArray(data.indicators) ? data.indicators : [],
    recommendation: data.recommendedAction || data.recommendation || '',
    recommendedActions: Array.isArray(data.recommendedActions) ? data.recommendedActions : [],
    evidenceUrl: data.evidenceUrl || null,
    source: 'firestore',
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
  };
}

function mergeAndSort(cloudItems, localItems) {
  const seen = new Set(cloudItems.map((i) => i.id));
  const cloudSignatures = new Set(
    cloudItems.map((i) => `${i.type}|${i.inputSummary}|${i.riskScore}`)
  );
  const uniqueLocal = localItems.filter(
    (i) => !seen.has(i.id) && !cloudSignatures.has(`${i.type}|${i.inputSummary}|${i.riskScore}`)
  );
  return [...cloudItems, ...uniqueLocal].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
}

export async function uploadEvidenceToStorage(file, uid) {
  if (!file || !auth.currentUser) return null;
  if (file.size >= 5 * 1024 * 1024) {
    throw new Error('Evidence file must be under 5 MB.');
  }
  if (file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
    throw new Error('Only image or PDF files are allowed.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `user-files/${uid}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(storageRef);
  return { fileName: file.name, storagePath, downloadUrl };
}

export async function runUrlSecurityScan({
  input,
  notes = '',
  uid,
  isDemoMode,
  evidenceFile,
  autoSyncFirebase = true
}) {
  let evidenceMeta = null;
  if (autoSyncFirebase && evidenceFile && auth.currentUser && !isDemoMode) {
    try {
      evidenceMeta = await withTimeout(
        uploadEvidenceToStorage(evidenceFile, auth.currentUser.uid),
        3000,
        'Evidence upload timed out'
      );
    } catch (err) {
      evidenceMeta = { error: err.message };
    }
  }

  const evaluated = analyzeUrlRuleEngine(input);
  const cleanNotes = String(notes || '').trim().slice(0, 400);
  const currentUser = auth.currentUser;
  const effectiveUid = currentUser?.uid || uid || 'demo-local-user';

  const record = {
    id: `scan_${Date.now()}`,
    uid: effectiveUid,
    userEmail: currentUser?.email || '',
    platform: 'web',
    type: 'URL',
    inputSummary: input.trim().slice(0, 250),
    notes: cleanNotes,
    riskScore: evaluated.score,
    riskLevel: evaluated.level,
    reasons: evaluated.reasons,
    indicators: evaluated.indicators,
    recommendation: evaluated.recommendation,
    parsed: evaluated.parsed,
    evidenceMeta,
    source: 'rule_engine',
    createdAt: new Date().toISOString()
  };

  if (autoSyncFirebase && currentUser && !isDemoMode) {
    try {
      const refDoc = await withTimeout(
        addDoc(collection(db, 'assessments'), {
          uid: currentUser.uid,
          userEmail: currentUser.email || '',
          platform: 'web',
          type: 'URL',
          inputSummary: record.inputSummary,
          notes: cleanNotes,
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: record.reasons,
          indicators: record.indicators,
          parsedDetails: record.parsed || null,
          recommendedAction: record.recommendation || null,
          evidenceUrl: evidenceMeta?.downloadUrl || null,
          createdAt: serverTimestamp()
        }),
        FIRESTORE_TIMEOUT_MS,
        'Firestore write timed out'
      );
      record.id = refDoc.id;
      record.source = 'firestore';
    } catch (err) {
      record.syncError = err?.message || 'Firestore write failed';
    }
  }

  saveLocalAssessment(record);
  return record;
}

export async function runTransactionRiskAssessment({
  payload,
  notes = '',
  uid,
  isDemoMode,
  autoSyncFirebase = true
}) {
  const evaluated = analyzeTransactionRuleEngine(payload);
  const cleanNotes = String(notes || '').trim().slice(0, 400);
  const currentUser = auth.currentUser;
  const effectiveUid = currentUser?.uid || uid || 'demo-local-user';

  const record = {
    id: `tx_${Date.now()}`,
    uid: effectiveUid,
    userEmail: currentUser?.email || '',
    platform: 'web',
    type: 'TRANSACTION',
    inputSummary: `Rs ${Number(payload.amount).toLocaleString('en-IN')}${payload.payeeVpa ? ` • ${payload.payeeVpa}` : ''}`,
    notes: cleanNotes,
    riskScore: evaluated.score,
    riskLevel: evaluated.level,
    reasons: evaluated.reasons,
    indicators: evaluated.indicators,
    recommendedActions: evaluated.recommendedActions,
    recommendation: evaluated.recommendation,
    payload,
    source: 'rule_engine',
    createdAt: new Date().toISOString()
  };

  if (autoSyncFirebase && currentUser && !isDemoMode) {
    try {
      const refDoc = await withTimeout(
        addDoc(collection(db, 'assessments'), {
          uid: currentUser.uid,
          userEmail: currentUser.email || '',
          platform: 'web',
          type: 'TRANSACTION',
          inputSummary: record.inputSummary,
          notes: cleanNotes,
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: record.reasons,
          indicators: record.indicators,
          recommendation: record.recommendation || null,
          recommendedActions: record.recommendedActions || [],
          payloadDetails: payload || null,
          createdAt: serverTimestamp()
        }),
        FIRESTORE_TIMEOUT_MS,
        'Firestore write timed out'
      );
      record.id = refDoc.id;
      record.source = 'firestore';
    } catch (err) {
      record.syncError = err?.message || 'Firestore write failed';
    }
  }

  saveLocalAssessment(record);
  return record;
}

export async function fetchUserAssessments(uid, isDemoMode) {
  const effectiveUid = auth.currentUser?.uid || uid || 'demo-local-user';
  const localItems = readLocalHistory(effectiveUid);

  if (!auth.currentUser || isDemoMode) {
    return localItems;
  }

  try {
    // Query solely on uid so no composite index is ever required
    const qSimple = query(
      collection(db, 'assessments'),
      where('uid', '==', auth.currentUser.uid),
      limit(150)
    );
    const snap = await withTimeout(getDocs(qSimple), FIRESTORE_TIMEOUT_MS, 'Firestore history read timed out');
    const cloudItems = snap.docs.map(mapFirestoreDoc);
    return mergeAndSort(cloudItems, localItems);
  } catch {
    return localItems;
  }
}

export function subscribeToUserAssessments(uid, isDemoMode, onUpdate) {
  const effectiveUid = auth.currentUser?.uid || uid || 'demo-local-user';
  if (!auth.currentUser || isDemoMode) {
    onUpdate(readLocalHistory(effectiveUid));
    return () => {};
  }

  const qLive = query(
    collection(db, 'assessments'),
    where('uid', '==', auth.currentUser.uid),
    limit(150)
  );
  return onSnapshot(
    qLive,
    (snap) => {
      const cloudItems = snap.docs.map(mapFirestoreDoc);
      const merged = mergeAndSort(cloudItems, readLocalHistory(effectiveUid));
      onUpdate(merged);
    },
    () => {
      onUpdate(readLocalHistory(effectiveUid));
    }
  );
}

export async function fetchAdminAnalytics() {
  if (!auth.currentUser) {
    throw new Error('Authentication required for admin analytics.');
  }

  try {
    const fn = httpsCallable(functions, 'getAdminStats');
    const res = await fn({});
    return res.data;
  } catch {
    const profileSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (!profileSnap.exists() || profileSnap.data()?.role !== 'admin') {
      throw new Error('Access denied: Admin privileges are required to view platform-wide telemetry.');
    }

    const [usersSnap, assessmentsSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(query(collection(db, 'assessments'), limit(200)))
    ]);

    const assessments = assessmentsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: data.uid || '',
        type: data.type || 'URL',
        inputSummary: data.inputSummary || '',
        riskScore: Number(data.riskScore || 0),
        riskLevel: data.riskLevel || 'LOW',
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null
      };
    });

    assessments.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return {
      totalUsers: usersSnap.size,
      totalAssessments: assessments.length,
      riskBreakdown: {
        LOW: assessments.filter((a) => a.riskLevel === 'LOW').length,
        MEDIUM: assessments.filter((a) => a.riskLevel === 'MEDIUM').length,
        HIGH: assessments.filter((a) => a.riskLevel === 'HIGH').length
      },
      typeBreakdown: {
        URL: assessments.filter((a) => a.type === 'URL' || a.type === 'UPI_ARTIFACT').length,
        TRANSACTION: assessments.filter((a) => a.type === 'TRANSACTION').length
      },
      recentActivity: assessments.slice(0, 15)
    };
  }
}
