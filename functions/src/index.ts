import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();
const db = getFirestore();

type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

interface AssessmentOutput {
  score: number;
  level: RiskLevel;
  reasons: string[];
  recommendation?: string;
}

const KNOWN_PSP_HANDLES = new Set([
  'oksbi',
  'okicici',
  'okhdfcbank',
  'okaxis',
  'ybl',
  'ibl',
  'axl',
  'paytm',
  'ptyes',
  'ptaxis',
  'pthdfc',
  'ptsbi',
  'apl',
  'rapl',
  'yapl',
  'upi',
  'sbi',
  'icici',
  'hdfcbank',
  'axisbank',
  'kotak'
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'cutt.ly',
  'rb.gy',
  'shorturl.at'
]);

const SCAM_KEYWORDS = [
  'kyc',
  'reward',
  'cashback',
  'prize',
  'lottery',
  'refund',
  'claim',
  'verify',
  'suspend',
  'blocked',
  'urgent'
];

function classify(score: number): RiskLevel {
  if (score >= 65) return 'HIGH';
  if (score >= 30) return 'MEDIUM';
  return 'LOW';
}

function assessUrl(raw: string): AssessmentOutput {
  let score = 0;
  const reasons: string[] = [];
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    return {
      score: 90,
      level: 'HIGH',
      reasons: ['The supplied value is not a valid URL.']
    };
  }

  const host = url.hostname.toLowerCase();
  if (url.protocol !== 'https:') {
    score += 25;
    reasons.push('The link does not use HTTPS.');
  }
  if (url.username || url.password) {
    score += 35;
    reasons.push('The URL contains embedded user credentials.');
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    score += 35;
    reasons.push('Payment link points directly to a raw IP address.');
  }
  if (host.includes('xn--')) {
    score += 30;
    reasons.push('The hostname uses internationalized/punycode characters.');
  }
  if (host.split('.').length > 4) {
    score += 10;
    reasons.push('The hostname has an unusually deep subdomain structure.');
  }
  if (URL_SHORTENERS.has(host)) {
    score += 25;
    reasons.push(`The URL uses a link shortener (${host}) that hides the final destination.`);
  }
  const officialDomains = new Set([
    'paytm.com',
    'phonepe.com',
    'pay.google.com',
    'npci.org.in',
    'bhimupi.org.in'
  ]);
  if (
    !officialDomains.has(host) &&
    (host.includes('upi') ||
      host.includes('bank') ||
      host.includes('paytm') ||
      host.includes('phonepe') ||
      host.includes('gpay'))
  ) {
    score += 10;
    reasons.push('The domain contains a payment-brand keyword; verify the exact official domain.');
  }
  if (url.href.length > 180) {
    score += 10;
    reasons.push('The URL is unusually long.');
  }

  const lower = url.href.toLowerCase();
  const hits = SCAM_KEYWORDS.filter((kw) => lower.includes(kw));
  if (hits.length > 0) {
    score += Math.min(35, hits.length * 12);
    reasons.push(`Detected social-engineering keywords: ${hits.join(', ')}.`);
  }

  const paParam = url.searchParams.get('pa');
  if (paParam && paParam.includes('@')) {
    const [, psp = ''] = paParam.toLowerCase().split('@');
    if (psp && !KNOWN_PSP_HANDLES.has(psp)) {
      score += 20;
      reasons.push(`Payee handle "@${psp}" is not in the standard verified NPCI handle list.`);
    }
  }

  if (reasons.length === 0) {
    reasons.push('No basic warning pattern detected.');
  }

  const bounded = Math.min(score, 100);
  return { score: bounded, level: classify(bounded), reasons };
}

function assessUpiPayload(raw: string): AssessmentOutput {
  if (/^https?:\/\//i.test(raw)) {
    return assessUrl(raw);
  }

  let score = 0;
  const reasons: string[] = [];

  if (/^upi:\/\//i.test(raw)) {
    const normalized = raw.replace(/^upi:\/\//i, 'https://upi.local/');
    const parsed = new URL(normalized);
    const pa = (parsed.searchParams.get('pa') || '').toLowerCase();
    const mode = parsed.searchParams.get('mode') || '';
    const pn = parsed.searchParams.get('pn') || '';
    const tn = parsed.searchParams.get('tn') || '';

    if (!pa || !pa.includes('@')) {
      score += 35;
      reasons.push('UPI URI is missing a valid payee VPA (pa).');
    } else {
      const [, psp = ''] = pa.split('@');
      if (!KNOWN_PSP_HANDLES.has(psp)) {
        score += 20;
        reasons.push(`PSP handle "@${psp}" is not a verified NPCI handle.`);
      }
    }
    if (mode === '04' || /collect|refund|cashback|kyc|claim/i.test(`${pn} ${tn}`)) {
      score += 35;
      reasons.push('UPI URI includes collect/refund lure indicators.');
    }
  } else if (raw.includes('@') && !raw.includes(' ')) {
    const [, psp = ''] = raw.toLowerCase().split('@');
    if (!KNOWN_PSP_HANDLES.has(psp)) {
      score += 22;
      reasons.push(`PSP handle "@${psp}" is not a verified NPCI handle.`);
    }
    const lower = raw.toLowerCase();
    const hits = SCAM_KEYWORDS.filter((kw) => lower.includes(kw));
    if (hits.length > 0) {
      score += Math.min(30, hits.length * 15);
      reasons.push(`VPA contains social-engineering keywords: ${hits.join(', ')}.`);
    }
  } else if (/^\+?[\d\s\-()]{7,18}$/.test(raw)) {
    const cleaned = raw.replace(/[\s\-().]/g, '');
    if (cleaned.startsWith('+') && !cleaned.startsWith('+91')) {
      score += 45;
      reasons.push('Foreign phone number detected; Indian UPI support does not use foreign callers.');
    } else if (/^(1800|1860|140)/.test(cleaned)) {
      score += 35;
      reasons.push('Telemarketer or toll-free lure number detected.');
    } else if (/^(?:\+?91|0)?[6-9]\d{9}$/.test(cleaned)) {
      reasons.push('Valid Indian 10-digit mobile number pattern detected.');
    } else {
      score += 35;
      reasons.push('Phone number does not match a valid 10-digit Indian mobile number.');
    }
  } else {
    return assessUrl(raw);
  }

  if (reasons.length === 0) {
    reasons.push('No basic warning pattern detected.');
  }

  const bounded = Math.min(score, 100);
  return { score: bounded, level: classify(bounded), reasons };
}

export const analyzeUrl = onCall({ region: 'asia-south1', enforceAppCheck: false }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in first.');
  }
  const raw = String(request.data?.url ?? '').trim();
  if (!raw || raw.length > 2048) {
    throw new HttpsError('invalid-argument', 'Enter a URL up to 2048 characters.');
  }
  const result = assessUrl(raw);
  const doc = await db.collection('assessments').add({
    uid: request.auth.uid,
    type: 'URL',
    inputSummary: raw.slice(0, 250),
    riskScore: result.score,
    riskLevel: result.level,
    reasons: result.reasons,
    createdAt: FieldValue.serverTimestamp()
  });
  return { id: doc.id, ...result };
});

export const analyzeUpiArtifact = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in first.');
    }
    const raw = String(request.data?.input ?? '').trim();
    if (!raw || raw.length > 2048) {
      throw new HttpsError('invalid-argument', 'Enter a UPI ID, phone number, QR string, or URL.');
    }
    const result = assessUpiPayload(raw);
    const doc = await db.collection('assessments').add({
      uid: request.auth.uid,
      type: 'UPI_ARTIFACT',
      inputSummary: raw.slice(0, 250),
      riskScore: result.score,
      riskLevel: result.level,
      reasons: result.reasons,
      createdAt: FieldValue.serverTimestamp()
    });
    return { id: doc.id, ...result };
  }
);

export const analyzeTransaction = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in first.');
    }
    const amount = Number(request.data?.amount);
    const isNewPayee = Boolean(request.data?.isNewPayee ?? request.data?.payeeTrust === 'NEW_UNKNOWN');
    const urgentRequest = Boolean(request.data?.urgentRequest ?? request.data?.urgencyPressure);
    const unknownContact = Boolean(request.data?.unknownContact);
    const suspiciousRequest = Boolean(request.data?.suspiciousRequest);
    const otpRequested = Boolean(request.data?.otpRequested);
    const screenShareActive = Boolean(request.data?.screenShareActive);

    if (!Number.isFinite(amount) || amount < 1 || amount > 10_000_000) {
      throw new HttpsError('invalid-argument', 'Enter a demo amount between 1 and 10,000,000.');
    }

    let score = 0;
    const reasons: string[] = [];
    if (amount >= 50_000) {
      score += 25;
      reasons.push('High-value demo transaction amount.');
    }
    if (isNewPayee) {
      score += 25;
      reasons.push('Payee is marked as new.');
    }
    if (urgentRequest) {
      score += 30;
      reasons.push('An urgent payment request was reported.');
    }
    if (unknownContact) {
      score += 25;
      reasons.push('Request came from an unknown contact.');
    }
    if (suspiciousRequest) {
      score += 25;
      reasons.push('Suspicious payment or collect request behavior was flagged.');
    }
    if (otpRequested) {
      score += 30;
      reasons.push('OTP/PIN request indicator flagged.');
    }
    if (screenShareActive) {
      score += 32;
      reasons.push('Active screen-sharing or remote-access indicator flagged.');
    }
    if (reasons.length === 0) {
      reasons.push('No selected demo risk indicators were detected.');
    }

    const bounded = Math.min(score, 100);
    const level = classify(bounded);
    const recommendation =
      bounded >= 65 ? 'BLOCK_TRANSACTION' : bounded >= 30 ? 'VERIFY_WITH_MFA' : 'APPROVE';

    const doc = await db.collection('assessments').add({
      uid: request.auth.uid,
      type: 'TRANSACTION',
      inputSummary: `Demo amount: ${amount}`,
      riskScore: bounded,
      riskLevel: level,
      recommendation,
      reasons,
      createdAt: FieldValue.serverTimestamp()
    });

    return { id: doc.id, score: bounded, level, reasons, recommendation };
  }
);

export const getAdminStats = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in first.');
    }

    const userDoc = await db.collection('users').doc(request.auth.uid).get();
    if (!userDoc.exists || userDoc.data()?.role !== 'admin') {
      throw new HttpsError(
        'permission-denied',
        'Admin role required. Assign admin privileges securely in Firestore or Firebase Admin SDK.'
      );
    }

    const [usersSnap, assessmentsSnap] = await Promise.all([
      db.collection('users').count().get(),
      db.collection('assessments').orderBy('createdAt', 'desc').limit(200).get()
    ]);

    const assessments = assessmentsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: data.uid || '',
        type: data.type || 'URL',
        inputSummary: data.inputSummary || '',
        riskScore: Number(data.riskScore || 0),
        riskLevel: (data.riskLevel || 'LOW') as RiskLevel,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null
      };
    });

    const riskBreakdown = {
      LOW: assessments.filter((a) => a.riskLevel === 'LOW').length,
      MEDIUM: assessments.filter((a) => a.riskLevel === 'MEDIUM').length,
      HIGH: assessments.filter((a) => a.riskLevel === 'HIGH').length
    };

    const typeBreakdown = {
      URL: assessments.filter((a) => a.type === 'URL' || a.type === 'UPI_ARTIFACT').length,
      TRANSACTION: assessments.filter((a) => a.type === 'TRANSACTION').length
    };

    return {
      totalUsers: usersSnap.data().count,
      totalAssessments: assessments.length,
      riskBreakdown,
      typeBreakdown,
      recentActivity: assessments.slice(0, 15)
    };
  }
);
