const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/env');
const { FirebaseStorageAdapter, formatFirebaseError } = require('./firebaseStorageAdapter');

const DEFAULT_CHECKLIST = [
  { id: 'mfa_pin', label: 'Biometric app lock + separate 6-digit UPI PIN enabled', category: 'Authentication', completed: false },
  { id: 'no_otp_share', label: 'Never share UPI PIN, OTP, or authorize unknown collect requests', category: 'OTP Fraud Defense', completed: false },
  { id: 'official_apps', label: 'Use only verified RBI/NPCI-certified UPI apps from official stores', category: 'App Integrity', completed: false },
  { id: 'no_screen_share', label: 'Block remote-access/screen-sharing apps during payments', category: 'Device Security', completed: false },
  { id: 'private_network', label: 'Avoid public/unsecured Wi-Fi when initiating UPI transfers', category: 'Network Security', completed: false },
  { id: 'tx_limits', label: 'Configure daily transaction velocity and amount caps', category: 'Risk Control', completed: false }
];

function createSeedData() {
  return {
    scans: [],
    assessments: [],
    incidents: [],
    checklist: DEFAULT_CHECKLIST
  };
}

class LocalStorageAdapter {
  constructor(filePath = config.dataFile) {
    this.filePath = filePath;
    this.data = null;
  }

  _ensureLoaded() {
    if (this.data) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
        if (!Array.isArray(this.data.checklist)) {
          this.data.checklist = DEFAULT_CHECKLIST;
        }
        return;
      } catch (_err) {
        // Re-seed if corrupted
      }
    }
    this.data = createSeedData();
    this._persist();
  }

  _persist() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
  }

  _id(prefix) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }

  async addScan(record) {
    this._ensureLoaded();
    const item = { id: this._id('scan'), ...record, createdAt: new Date().toISOString() };
    this.data.scans.unshift(item);
    this.data.scans = this.data.scans.slice(0, 100);
    this._persist();
    return item;
  }

  async listScans() {
    this._ensureLoaded();
    return this.data.scans;
  }

  async addAssessment(record) {
    this._ensureLoaded();
    const item = { id: this._id('tx'), ...record, createdAt: new Date().toISOString() };
    this.data.assessments.unshift(item);
    this.data.assessments = this.data.assessments.slice(0, 100);
    this._persist();
    return item;
  }

  async listAssessments() {
    this._ensureLoaded();
    return this.data.assessments;
  }

  async addIncident(record) {
    this._ensureLoaded();
    const item = {
      id: this._id('inc'),
      status: 'REPORTED',
      ...record,
      createdAt: new Date().toISOString()
    };
    this.data.incidents.unshift(item);
    this._persist();
    return item;
  }

  async listIncidents() {
    this._ensureLoaded();
    return this.data.incidents;
  }

  async updateIncidentStatus(id, status) {
    this._ensureLoaded();
    const incident = this.data.incidents.find((item) => item.id === id);
    if (!incident) return null;
    incident.status = status;
    incident.updatedAt = new Date().toISOString();
    this._persist();
    return incident;
  }

  async getChecklist() {
    this._ensureLoaded();
    return this.data.checklist;
  }

  async updateChecklistItem(id, completed) {
    this._ensureLoaded();
    const target = this.data.checklist.find((item) => item.id === id);
    if (!target) return null;
    target.completed = Boolean(completed);
    this._persist();
    return this.data.checklist;
  }
}

class HybridStorageAdapter {
  constructor(localAdapter = new LocalStorageAdapter(), firebaseAdapter = new FirebaseStorageAdapter()) {
    this.local = localAdapter;
    this.firebase = firebaseAdapter;
    this.lastSyncError = null;
  }

  async _mirror(fn) {
    try {
      const res = await fn();
      this.lastSyncError = null;
      return res;
    } catch (err) {
      this.lastSyncError = formatFirebaseError(err);
      return null;
    }
  }

  async addScan(record) {
    const item = await this.local.addScan(record);
    await this._mirror(() => this.firebase.addScan(item));
    return item;
  }

  async listScans() {
    return this.local.listScans();
  }

  async addAssessment(record) {
    const item = await this.local.addAssessment(record);
    await this._mirror(() => this.firebase.addAssessment(item));
    return item;
  }

  async listAssessments() {
    return this.local.listAssessments();
  }

  async addIncident(record) {
    const item = await this.local.addIncident(record);
    await this._mirror(() => this.firebase.addIncident(item));
    return item;
  }

  async listIncidents() {
    return this.local.listIncidents();
  }

  async updateIncidentStatus(id, status) {
    const updated = await this.local.updateIncidentStatus(id, status);
    if (updated) {
      await this._mirror(() => this.firebase.updateIncidentStatus(id, status));
    }
    return updated;
  }

  async getChecklist() {
    return this.local.getChecklist();
  }

  async updateChecklistItem(id, completed) {
    const updated = await this.local.updateChecklistItem(id, completed);
    if (updated) {
      await this._mirror(() => this.firebase.syncChecklist(updated));
    }
    return updated;
  }

  async getFirebaseStatus() {
    return this.firebase.checkConnection();
  }

  async syncToFirebase() {
    this.local._ensureLoaded();
    try {
      const summary = await this.firebase.syncSnapshot(this.local.data);
      this.lastSyncError = null;
      return { ok: true, projectId: config.firebaseProjectId, ...summary };
    } catch (err) {
      const formatted = formatFirebaseError(err);
      this.lastSyncError = formatted;
      return { ok: false, projectId: config.firebaseProjectId, ...formatted };
    }
  }
}

let singletonAdapter = null;

function getStorageAdapter(customFilePath) {
  if (customFilePath) {
    return new LocalStorageAdapter(customFilePath);
  }
  if (!singletonAdapter) {
    if (config.dataMode === 'local') {
      singletonAdapter = new LocalStorageAdapter();
    } else {
      singletonAdapter = new HybridStorageAdapter(new LocalStorageAdapter(), new FirebaseStorageAdapter());
    }
  }
  return singletonAdapter;
}

module.exports = {
  LocalStorageAdapter,
  HybridStorageAdapter,
  getStorageAdapter,
  DEFAULT_CHECKLIST
};
