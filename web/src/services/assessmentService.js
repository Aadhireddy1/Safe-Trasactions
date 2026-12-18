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
  orderBy,
  query,
  where,
  limit,
  ref,
  uploadBytes,
  getDownloadURL,
  httpsCallable,
  serverTimestamp
} from '../firebase/config';
import {
  analyzeTransactionRuleEngine,
  analyzeUrlRuleEngine
} from '../utils/riskEngine';

const LOCAL_HISTORY_KEY = 'upi_shield_local_assessments_v1';
const CLOUD_TIMEOUT_MS = 800;
let cloudBackoffUntil = 0;

function isCloudCoolingDown() {
  return Date.now() < cloudBackoffUntil;
}

function markCloudHealthy() {
  cloudBackoffUntil = 0;
}

function markCloudDegraded() {
  cloudBackoffUntil = Date.now() + 45000;
}

function withTimeout(promise, ms = CLOUD_TIMEOUT_MS, label = 'Cloud request timed out') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      markCloudDegraded();
      reject(new Error(label));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        markCloudHealthy();
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        markCloudDegraded();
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
    const current = readLocalHistory(null);
    const next = [record, ...current].slice(0, 100);
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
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

export async function runUrlSecurityScan({ input, uid, isDemoMode, evidenceFile, autoSyncFirebase = true }) {
  let evidenceMeta = null;
  if (autoSyncFirebase && evidenceFile && auth.currentUser && !isDemoMode && !isCloudCoolingDown()) {
    try {
      evidenceMeta = await withTimeout(
        uploadEvidenceToStorage(evidenceFile, auth.currentUser.uid),
        1200,
        'Evidence upload timed out'
      );
    } catch (err) {
      evidenceMeta = { error: err.message };
    }
  }

  const evaluated = analyzeUrlRuleEngine(input);
  const record = {
    id: `scan_${Date.now()}`,
    uid: uid || 'demo-local-user',
    type: 'URL',
    inputSummary: input.trim().slice(0, 250),
    riskScore: evaluated.score,
    riskLevel: evaluated.level,
    reasons: evaluated.reasons,
    indicators: evaluated.indicators,
    recommendation: evaluated.recommendation,
    parsed: evaluated.parsed,
    evidenceMeta,
    source: autoSyncFirebase && auth.currentUser && !isDemoMode ? 'firestore_syncing' : 'rule_engine',
    createdAt: new Date().toISOString()
  };

  saveLocalAssessment(record);

  if (autoSyncFirebase && auth.currentUser && !isDemoMode) {
    const currentUid = auth.currentUser.uid;
    const payload = /^https?:\/\//i.test(input.trim()) ? { url: input.trim() } : { input: input.trim() };
    const fnName = /^https?:\/\//i.test(input.trim()) ? 'analyzeUrl' : 'analyzeUpiArtifact';
    void withTimeout(httpsCallable(functions, fnName)(payload), 1500, 'Cloud Function timed out')
      .catch(() =>
        addDoc(collection(db, 'assessments'), {
          uid: currentUid,
          type: 'URL',
          inputSummary: record.inputSummary,
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: record.reasons,
          indicators: record.indicators,
          parsedDetails: record.parsed || null,
          recommendedAction: record.recommendation || null,
          evidenceUrl: evidenceMeta?.downloadUrl || null,
          createdAt: serverTimestamp()
        })
      )
      .catch(() => null);
  }

  return record;
}

export async function runTransactionRiskAssessment({ payload, uid, isDemoMode, autoSyncFirebase = true }) {
  const evaluated = analyzeTransactionRuleEngine(payload);
  const record = {
    id: `tx_${Date.now()}`,
    uid: uid || 'demo-local-user',
    type: 'TRANSACTION',
    inputSummary: `Rs ${Number(payload.amount).toLocaleString('en-IN')}${payload.payeeVpa ? ` • ${payload.payeeVpa}` : ''}`,
    riskScore: evaluated.score,
    riskLevel: evaluated.level,
    reasons: evaluated.reasons,
    indicators: evaluated.indicators,
    recommendedActions: evaluated.recommendedActions,
    recommendation: evaluated.recommendation,
    payload,
    source: autoSyncFirebase && auth.currentUser && !isDemoMode ? 'firestore_syncing' : 'rule_engine',
    createdAt: new Date().toISOString()
  };

  saveLocalAssessment(record);

  if (autoSyncFirebase && auth.currentUser && !isDemoMode) {
    const currentUid = auth.currentUser.uid;
    void withTimeout(httpsCallable(functions, 'analyzeTransaction')(payload), 1500, 'Cloud Function timed out')
      .catch(() =>
        addDoc(collection(db, 'assessments'), {
          uid: currentUid,
          type: 'TRANSACTION',
          inputSummary: record.inputSummary,
          riskScore: record.riskScore,
          riskLevel: record.riskLevel,
          reasons: record.reasons,
          indicators: record.indicators,
          recommendation: record.recommendation || null,
          recommendedActions: record.recommendedActions || [],
          payloadDetails: payload || null,
          createdAt: serverTimestamp()
        })
      )
      .catch(() => null);
  }

  return record;
}

export async function fetchUserAssessments(uid, isDemoMode) {
  const targetUid = uid || 'demo-local-user';
  const localItems = readLocalHistory(targetUid);

  if (!auth.currentUser || isDemoMode || isCloudCoolingDown()) {
    return localItems;
  }

  try {
    const q = query(
      collection(db, 'assessments'),
      where('uid', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await withTimeout(getDocs(q), CLOUD_TIMEOUT_MS, 'Firestore history read timed out');
    const cloudItems = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: data.uid,
        type: data.type || 'URL',
        inputSummary: data.inputSummary || '',
        riskScore: Number(data.riskScore || 0),
        riskLevel: data.riskLevel || 'LOW',
        reasons: Array.isArray(data.reasons) ? data.reasons : [],
        indicators: Array.isArray(data.indicators) ? data.indicators : [],
        evidenceUrl: data.evidenceUrl || null,
        source: 'firestore',
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
      };
    });

    const seen = new Set(cloudItems.map((i) => i.id));
    return [...cloudItems, ...localItems.filter((i) => !seen.has(i.id))].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  } catch {
    // Fallback query without composite index if index is not yet created
    try {
      const qSimple = query(collection(db, 'assessments'), where('uid', '==', auth.currentUser.uid), limit(100));
      const snap = await withTimeout(getDocs(qSimple), CLOUD_TIMEOUT_MS, 'Firestore fallback read timed out');
      const cloudItems = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: data.uid,
          type: data.type || 'URL',
          inputSummary: data.inputSummary || '',
          riskScore: Number(data.riskScore || 0),
          riskLevel: data.riskLevel || 'LOW',
          reasons: Array.isArray(data.reasons) ? data.reasons : [],
          indicators: Array.isArray(data.indicators) ? data.indicators : [],
          source: 'firestore',
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
        };
      });
      return [...cloudItems, ...localItems].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    } catch {
      return localItems;
    }
  }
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
    // Direct Firestore admin read fallback (enforced by firestore.rules isAdmin())
    const profileSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (!profileSnap.exists() || profileSnap.data()?.role !== 'admin') {
      throw new Error('Access denied: Admin privileges are required to view platform-wide telemetry.');
    }

    const [usersSnap, assessmentsSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(query(collection(db, 'assessments'), orderBy('createdAt', 'desc'), limit(200)))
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

    return {
      totalUsers: usersSnap.size,
      totalAssessments: assessments.length,
      riskBreakdown: {
        LOW: assessments.filter((a) => a.riskLevel === 'LOW').length,
        MEDIUM: assessments.filter((a) => a.riskLevel === 'MEDIUM').length,
        HIGH: assessments.filter((a) => a.riskLevel === 'HIGH').length
      },
      typeBreakdown: {
        URL: assessments.filter((a) => a.type !== 'TRANSACTION').length,
        TRANSACTION: assessments.filter((a) => a.type === 'TRANSACTION').length
      },
      recentActivity: assessments.slice(0, 15)
    };
  }
}
