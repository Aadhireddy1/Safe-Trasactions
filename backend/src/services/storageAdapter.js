const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/env');
const { FirebaseStorageAdapter, formatFirebaseError } = require('./firebaseStorageAdapter');

const DEFAULT_CHECKLIST = [
  { id: 'mfa_pin', label: 'Biometric app lock + separate 6-digit UPI PIN enabled', category: 'Authentication', completed: true },
  { id: 'no_otp_share', label: 'Never share UPI PIN, OTP, or authorize unknown collect requests', category: 'OTP Fraud Defense', completed: true },
  { id: 'official_apps', label: 'Use only verified RBI/NPCI-certified UPI apps from official stores', category: 'App Integrity', completed: true },
  { id: 'no_screen_share', label: 'Block remote-access/screen-sharing apps during payments', category: 'Device Security', completed: false },
  { id: 'private_network', label: 'Avoid public/unsecured Wi-Fi when initiating UPI transfers', category: 'Network Security', completed: false },
  { id: 'tx_limits', label: 'Configure daily transaction velocity and amount caps', category: 'Risk Control', completed: true }
];

function createSeedData() {
  const now = Date.now();
  return {
    scans: [
      {
        id: 'scan_seed_1',
        input: 'upi://pay?pa=merchant.mart@okicici&pn=FreshMart%20Store&am=450&cu=INR&tn=Groceries',
        inputType: 'UPI_URI',
        riskScore: 8,
        riskLevel: 'LOW',
        threatCategories: [],
        findings: [{ code: 'VERIFIED_HANDLE', severity: 'INFO', message: 'Recognized PSP handle (@okicici) with clean URI parameters.' }],
        parsed: { vpa: 'merchant.mart@okicici', payeeName: 'FreshMart Store', amount: 450, mode: '00' },
        createdAt: new Date(now - 3600_000 * 12).toISOString()
      },
      {
        id: 'scan_seed_2',
        input: 'http://upi-kyc-reward-claim.bit.ly/verify?pa=support-desk@paytmm&am=4999',
        inputType: 'PAYMENT_LINK',
        riskScore: 94,
        riskLevel: 'HIGH',
        threatCategories: ['PHISHING_LINK', 'FAKE_PAYMENT_LINK', 'VPA_SPOOFING', 'UNSECURE_TRANSPORT'],
        findings: [
          { code: 'INSECURE_HTTP', severity: 'HIGH', message: 'Uses unencrypted HTTP instead of HTTPS.' },
          { code: 'URL_SHORTENER', severity: 'HIGH', message: 'Uses shortened/obfuscated link domain (bit.ly).' },
          { code: 'SCAM_KEYWORDS', severity: 'CRITICAL', message: 'Contains high-risk social engineering keywords: kyc, reward, claim, verify.' },
          { code: 'TYPOSQUAT_PSP', severity: 'CRITICAL', message: 'Suspicious typosquatted PSP handle "@paytmm" mimics "@paytm".' }
        ],
        parsed: { vpa: 'support-desk@paytmm', amount: 4999 },
        createdAt: new Date(now - 3600_000 * 6).toISOString()
      },
      {
        id: 'scan_seed_3',
        input: 'upi://pay?pa=cashback.help@ybl&pn=Instant%20Refund&am=1999&mode=04&tn=Claim%20Refund%20Urgent',
        inputType: 'UPI_URI',
        riskScore: 78,
        riskLevel: 'HIGH',
        threatCategories: ['COLLECT_TRAP', 'PHISHING_LINK'],
        findings: [
          { code: 'COLLECT_MODE_LURE', severity: 'HIGH', message: 'Mode 04 / collect-style lure combined with refund/cashback language.' },
          { code: 'SCAM_KEYWORDS', severity: 'HIGH', message: 'Refunds do not require entering your UPI PIN to receive money.' }
        ],
        parsed: { vpa: 'cashback.help@ybl', payeeName: 'Instant Refund', amount: 1999, mode: '04' },
        createdAt: new Date(now - 3600_000 * 3).toISOString()
      }
    ],
    assessments: [
      {
        id: 'tx_seed_1',
        payeeVpa: 'campus.canteen@oksbi',
        amount: 120,
        baselineAvgAmount: 500,
        transactionType: 'QR_SCAN',
        payeeTrust: 'VERIFIED_MERCHANT',
        networkType: 'CELLULAR',
        authMethod: 'BIOMETRIC_MFA',
        riskScore: 10,
        riskLevel: 'LOW',
        recommendation: 'APPROVE',
        protectionScore: 95,
        flags: [],
        createdAt: new Date(now - 3600_000 * 10).toISOString()
      },
      {
        id: 'tx_seed_2',
        payeeVpa: 'verify.kyc.agent@axl',
        amount: 24500,
        baselineAvgAmount: 1500,
        transactionType: 'COLLECT_REQUEST',
        payeeTrust: 'NEW_UNKNOWN',
        networkType: 'PUBLIC_WIFI',
        authMethod: 'UPI_PIN_ONLY',
        otpRequested: true,
        urgencyPressure: true,
        screenShareActive: true,
        riskScore: 96,
        riskLevel: 'HIGH',
        recommendation: 'BLOCK_TRANSACTION',
        protectionScore: 34,
        flags: ['OTP_FRAUD_INDICATOR', 'SCREEN_SHARE_ACTIVE', 'AMOUNT_ANOMALY', 'PUBLIC_WIFI', 'URGENCY_SOCIAL_ENGINEERING'],
        createdAt: new Date(now - 3600_000 * 2).toISOString()
      }
    ],
    incidents: [
      {
        id: 'inc_seed_1',
        title: 'Fake Bank KYC Update SMS with UPI Collect Link',
        category: 'Phishing & Fake Payment Links',
        vpaOrUrl: 'kyc-desk@paytmm',
        amountAtRisk: 9500,
        description: 'Received SMS threatening account suspension unless Rs 9,500 verification collect request was approved.',
        severity: 'HIGH',
        status: 'VERIFIED_THREAT',
        reportedBy: 'Demo User',
        createdAt: new Date(now - 86400_000).toISOString()
      },
      {
        id: 'inc_seed_2',
        title: 'Caller Asked to Install AnyDesk & Share OTP for Cashback',
        category: 'OTP Fraud & Unauthorized Access',
        vpaOrUrl: 'cashback-claim@ybl',
        amountAtRisk: 15000,
        description: 'Fraudster impersonated customer support and asked to read bank OTP over call while screen sharing.',
        severity: 'HIGH',
        status: 'UNDER_REVIEW',
        reportedBy: 'Demo User',
        createdAt: new Date(now - 43200_000).toISOString()
      }
    ],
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
