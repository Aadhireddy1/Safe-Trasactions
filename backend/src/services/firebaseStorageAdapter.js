const { initializeApp, getApps, getApp } = require('firebase/app');
const {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  getDocFromServer,
  getDocsFromServer,
  query,
  orderBy,
  limit
} = require('firebase/firestore');
const config = require('../config/env');

let cachedDb = null;

function getFirebaseDb() {
  if (cachedDb) return cachedDb;
  const app = getApps().length ? getApp() : initializeApp(config.firebaseConfig);
  cachedDb = getFirestore(app);
  return cachedDb;
}

function formatFirebaseError(err) {
  const code = err && err.code ? String(err.code) : 'unknown';
  const message = err && err.message ? String(err.message) : 'Firebase request failed';
  if (code === 'permission-denied' || message.includes('PERMISSION_DENIED')) {
    return {
      code: 'permission-denied',
      message:
        'Cloud Firestore permission denied. Ensure Cloud Firestore is created in Firebase Console (safe-trasactions) and security rules allow read/write access.'
    };
  }
  return { code, message };
}

function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean;
  }
  return value;
}

class FirebaseStorageAdapter {
  constructor(dbOverride = null) {
    this.db = dbOverride || getFirebaseDb();
    this.lastStatus = {
      connected: false,
      projectId: config.firebaseProjectId,
      checkedAt: null,
      code: null,
      message: 'Not checked yet'
    };
  }

  async checkConnection(timeoutMs = 5000) {
    try {
      const checkPromise = getDocsFromServer(
        query(collection(this.db, 'upi_scans'), limit(1))
      );
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Firestore connection check timed out')), timeoutMs)
      );
      await Promise.race([checkPromise, timeoutPromise]);
      this.lastStatus = {
        connected: true,
        projectId: config.firebaseProjectId,
        checkedAt: new Date().toISOString(),
        code: 'ok',
        message: `Connected to Cloud Firestore (${config.firebaseProjectId})`
      };
      return this.lastStatus;
    } catch (err) {
      const formatted = formatFirebaseError(err);
      this.lastStatus = {
        connected: false,
        projectId: config.firebaseProjectId,
        checkedAt: new Date().toISOString(),
        code: formatted.code,
        message: formatted.message
      };
      return this.lastStatus;
    }
  }

  async addScan(record) {
    await setDoc(doc(this.db, 'upi_scans', record.id), stripUndefined({
      ...record,
      source: 'backend',
      syncedAt: new Date().toISOString()
    }));
    return record;
  }

  async listScans() {
    const snap = await getDocsFromServer(
      query(collection(this.db, 'upi_scans'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => d.data());
  }

  async addAssessment(record) {
    await setDoc(
      doc(this.db, 'tx_assessments', record.id),
      stripUndefined({
        ...record,
        source: 'backend',
        syncedAt: new Date().toISOString()
      })
    );
    return record;
  }

  async listAssessments() {
    const snap = await getDocsFromServer(
      query(collection(this.db, 'tx_assessments'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => d.data());
  }

  async addIncident(record) {
    await setDoc(
      doc(this.db, 'incidents', record.id),
      stripUndefined({
        ...record,
        source: 'backend',
        syncedAt: new Date().toISOString()
      })
    );
    return record;
  }

  async listIncidents() {
    const snap = await getDocsFromServer(
      query(collection(this.db, 'incidents'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => d.data());
  }

  async updateIncidentStatus(id, status) {
    await updateDoc(doc(this.db, 'incidents', id), {
      status,
      updatedAt: new Date().toISOString()
    });
    return { id, status };
  }

  async getChecklist() {
    const snap = await getDocFromServer(doc(this.db, 'user_checklists', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return Array.isArray(data?.checklist) ? data.checklist : null;
  }

  async syncChecklist(checklist) {
    await setDoc(doc(this.db, 'user_checklists', 'public'), {
      checklist,
      source: 'backend',
      updatedAt: new Date().toISOString()
    });
    return checklist;
  }

  async syncSnapshot(localData) {
    const ops = [];
    for (const scan of (localData.scans || []).slice(0, 25)) {
      ops.push(this.addScan(scan));
    }
    for (const assessment of (localData.assessments || []).slice(0, 25)) {
      ops.push(this.addAssessment(assessment));
    }
    for (const incident of (localData.incidents || []).slice(0, 25)) {
      ops.push(this.addIncident(incident));
    }
    if (Array.isArray(localData.checklist)) {
      ops.push(this.syncChecklist(localData.checklist));
    }
    await Promise.all(ops);
    return {
      syncedScans: Math.min(25, (localData.scans || []).length),
      syncedAssessments: Math.min(25, (localData.assessments || []).length),
      syncedIncidents: Math.min(25, (localData.incidents || []).length),
      syncedChecklist: Array.isArray(localData.checklist)
    };
  }
}

module.exports = {
  FirebaseStorageAdapter,
  formatFirebaseError
};
