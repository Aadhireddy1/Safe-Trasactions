import type {
  AwarenessResponse,
  ChecklistItem,
  DashboardMetricsResponse,
  IncidentRecord,
  ScanFinding,
  ScanRecord,
  TransactionAssessment,
  UploadedScanMeta
} from './apiClient';

const STORAGE_KEY = 'upi_shield_app_local_store_v1';

const KNOWN_PSP_HANDLES = new Set([
  'oksbi', 'okicici', 'okhdfcbank', 'okaxis',
  'ybl', 'ibl', 'axl',
  'paytm', 'ptyes', 'ptaxis', 'pthdfc', 'ptsbi',
  'apl', 'rapl', 'yapl',
  'upi', 'sbi', 'icici', 'hdfcbank', 'axisbank', 'kotak',
  'barodampay', 'fbl', 'indus', 'pnb', 'cnrb', 'unionbank',
  'ikwik', 'jupiteraxis', 'slice', 'postbank', 'airtel', 'jio'
]);

const PSP_PROVIDER_MAP: Record<string, string> = {
  oksbi: 'State Bank of India (Google Pay)',
  okicici: 'ICICI Bank (Google Pay)',
  okhdfcbank: 'HDFC Bank (Google Pay)',
  okaxis: 'Axis Bank (Google Pay)',
  ybl: 'Yes Bank (PhonePe)',
  ibl: 'ICICI Bank (PhonePe)',
  axl: 'Axis Bank (PhonePe)',
  paytm: 'Paytm PSP',
  ptyes: 'Yes Bank (Paytm)',
  ptaxis: 'Axis Bank (Paytm)',
  pthdfc: 'HDFC Bank (Paytm)',
  ptsbi: 'SBI (Paytm)',
  apl: 'Amazon Pay (Axis)',
  rapl: 'Amazon Pay (RBL)',
  yapl: 'Amazon Pay (Yes Bank)',
  upi: 'BHIM / NPCI',
  sbi: 'State Bank of India',
  icici: 'ICICI Bank',
  hdfcbank: 'HDFC Bank',
  axisbank: 'Axis Bank',
  kotak: 'Kotak Mahindra Bank',
  airtel: 'Airtel Payments Bank',
  jio: 'Jio Payments Bank'
};

const TYPOSQUAT_PAIRS: Array<[string, RegExp]> = [
  ['paytm', /^payt[mn]{2,}$|^p4ytm$|^paytm[-_.]?(kyc|help|support|refund|care)/i],
  ['oksbi', /^oksb[1l]$|^0ksbi$|^oksbi[-_.]?(help|kyc|care)/i],
  ['okicici', /^ok1cici$|^okic1ci$|^okicic1$|^okicici[-_.]?(help|kyc|care)/i],
  ['ybl', /^yb1$|^ybl[-_.]?(help|refund|kyc|care)/i],
  ['upi', /^upi[-_.]?(verify|kyc|help|support|refund|reward)/i]
];

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at'
]);

const SCAM_KEYWORDS = [
  'kyc', 'reward', 'cashback', 'prize', 'lottery', 'winner', 'refund', 'claim',
  'verify', 'suspend', 'blocked', 'urgent', 'otp', 'pin', 'support-desk', 'customer-care'
];

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'mfa_pin', label: 'Biometric app lock + separate 6-digit UPI PIN enabled', category: 'Authentication', completed: false },
  { id: 'no_otp_share', label: 'Never share UPI PIN, OTP, or authorize unknown collect requests', category: 'OTP Fraud Defense', completed: false },
  { id: 'official_apps', label: 'Use only verified RBI/NPCI-certified UPI apps from official stores', category: 'App Integrity', completed: false },
  { id: 'no_screen_share', label: 'Block remote-access/screen-sharing apps during payments', category: 'Device Security', completed: false },
  { id: 'private_network', label: 'Avoid public/unsecured Wi-Fi when initiating UPI transfers', category: 'Network Security', completed: false },
  { id: 'tx_limits', label: 'Configure daily transaction velocity and amount caps', category: 'Risk Control', completed: false }
];

const AWARENESS_MODULES: AwarenessResponse['modules'] = [
  {
    id: 'phishing_links',
    title: 'Detecting Fake Payment & Phishing Links',
    category: 'Phishing Defense',
    summary:
      'Attackers send SMS, WhatsApp, or email links mimicking bank KYC or cashback portals to trick users into authorizing outgoing UPI payments.',
    keyTakeaways: [
      'Always verify the domain uses HTTPS and belongs to your official bank or PSP.',
      'Reject shortened URLs (bit.ly, tinyurl) claiming urgent KYC updates or refunds.',
      'Inspect the payee VPA handle carefully for typosquatting (e.g., @paytmm vs @paytm).'
    ]
  },
  {
    id: 'otp_collect_fraud',
    title: 'Preventing OTP Fraud & UPI Collect Traps',
    category: 'OTP & Collect Defense',
    summary:
      'Entering your UPI PIN or sharing an OTP NEVER deposits money into your account—it only authorizes debit transactions.',
    keyTakeaways: [
      'You never need to enter a UPI PIN or scan a QR code to receive money or a refund.',
      'Decline unexpected UPI Collect requests, especially those marked urgent or cashback.',
      'Never read out bank OTPs or install remote-access apps (AnyDesk, TeamViewer) during support calls.'
    ]
  },
  {
    id: 'encryption_mfa',
    title: 'Encryption, MFA & Secure Payment Gateways',
    category: 'Protection Mechanisms',
    summary:
      'Combining TLS/end-to-end encryption, device binding, biometric MFA, and secure NPCI-compliant gateways significantly reduces unauthorized access.',
    keyTakeaways: [
      'Enable biometric/device lock separately from your 6-digit UPI PIN.',
      'Keep your smartphone OS and UPI banking app updated with the latest security patches.',
      'Avoid executing financial transactions over unsecured public Wi-Fi networks.'
    ]
  }
];

const QUIZ_QUESTIONS = [
  {
    id: 'q1',
    question: 'A buyer on a marketplace sends you a QR code and says "Scan this and enter your UPI PIN to receive Rs 5,000." What should you do?',
    options: [
      'Scan the QR and enter the PIN quickly before it expires',
      'Decline immediately — scanning a QR and entering a PIN always debits money, never receives it',
      'Enter the PIN only if the caller shares an OTP first',
      'Use public Wi-Fi so the transaction stays anonymous'
    ],
    correctIndex: 1,
    explanation: 'UPI PIN authorization is strictly for sending/debiting money. Receiving money never requires scanning a QR code or entering your PIN.'
  },
  {
    id: 'q2',
    question: 'Which UPI link or VPA is the strongest indicator of a phishing / spoofing attack?',
    options: [
      'upi://pay?pa=freshmart@okicici&pn=FreshMart&am=250',
      'http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm',
      'upi://pay?pa=citylibrary@oksbi&pn=CityLibrary&am=50',
      'https://razorpay.com verified merchant checkout'
    ],
    correctIndex: 1,
    explanation: 'It combines unencrypted HTTP, a URL shortener (bit.ly), scam keywords (kyc, reward, claim), and a typosquatted PSP handle (@paytmm).'
  },
  {
    id: 'q3',
    question: 'According to UPI security best practices, which combination provides the strongest transaction protection?',
    options: [
      'Sharing OTPs with verified support agents over screen-share',
      'Using the same 4-digit PIN for phone lock and UPI',
      'End-to-end encryption + biometric Multi-Factor Authentication + NPCI-verified secure gateway',
      'Disabling transaction alerts to reduce notification clutter'
    ],
    correctIndex: 2,
    explanation: 'Encryption, MFA (biometrics + device binding + UPI PIN), and secure payment gateways jointly mitigate unauthorized access and interception.'
  },
  {
    id: 'q4',
    question: 'A caller claiming to be from your bank asks you to install a remote screen-sharing app to unblock your UPI ID. What is the risk?',
    options: [
      'Unauthorized access and OTP/PIN capture leading to immediate account drain',
      'Faster KYC verification',
      'Lower transaction fees',
      'No risk if you keep Bluetooth turned off'
    ],
    correctIndex: 0,
    explanation: 'Remote access tools let attackers view SMS OTPs, hijack sessions, and trigger unauthorized transfers.'
  }
];

interface LocalStoreState {
  scans: ScanRecord[];
  assessments: TransactionAssessment[];
  incidents: IncidentRecord[];
  checklist: ChecklistItem[];
}

let memoryStore: LocalStoreState | null = null;

function loadStore(): LocalStoreState {
  if (memoryStore) return memoryStore;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
        memoryStore = {
          scans: Array.isArray(parsed.scans) ? parsed.scans : [],
          assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
          incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
          checklist: Array.isArray(parsed.checklist) && parsed.checklist.length > 0
            ? parsed.checklist
            : DEFAULT_CHECKLIST.map((item) => ({ ...item }))
        };
        return memoryStore;
      }
    }
  } catch {
    // fallback to in-memory
  }
  memoryStore = {
    scans: [],
    assessments: [],
    incidents: [],
    checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item }))
  };
  return memoryStore;
}

function persistStore(state: LocalStoreState): void {
  memoryStore = state;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage limits
  }
}

function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function classifyRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (score >= 65) return 'HIGH';
  if (score >= 30) return 'MEDIUM';
  return 'LOW';
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function addFinding(
  findings: ScanFinding[],
  threats: Set<string>,
  code: string,
  severity: ScanFinding['severity'],
  message: string,
  threatCategory?: string | null
) {
  findings.push({ code, severity, message });
  if (threatCategory) threats.add(threatCategory);
}

function inspectVpa(vpa: string, findings: ScanFinding[], threats: Set<string>) {
  let score = 0;
  const trimmed = String(vpa || '').trim().toLowerCase();
  const vpaPattern = /^[a-z0-9._-]{2,}@[a-z0-9.-]{2,}$/;

  if (!vpaPattern.test(trimmed)) {
    score += 35;
    addFinding(findings, threats, 'INVALID_VPA_FORMAT', 'HIGH', `VPA "${trimmed}" does not follow standard handle@psp format.`, 'VPA_SPOOFING');
    return { score, valid: false, handle: '', psp: '', pspProvider: '', isKnownPsp: false, isPhoneMapped: false };
  }

  const [localPart, psp] = trimmed.split('@');

  for (const [, pattern] of TYPOSQUAT_PAIRS) {
    if (pattern.test(psp) || pattern.test(localPart)) {
      score += 35;
      addFinding(findings, threats, 'TYPOSQUAT_PSP', 'CRITICAL', `Suspicious handle or PSP "${trimmed}" mimics a legitimate provider or support desk.`, 'VPA_SPOOFING');
      break;
    }
  }

  if (!KNOWN_PSP_HANDLES.has(psp)) {
    score += 18;
    addFinding(findings, threats, 'UNRECOGNIZED_PSP', 'MEDIUM', `PSP handle "@${psp}" is not in the standard verified NPCI handle list.`, 'VPA_SPOOFING');
  } else {
    findings.push({
      code: 'VERIFIED_PSP',
      severity: 'INFO',
      message: `Recognized UPI PSP handle (@${psp}${PSP_PROVIDER_MAP[psp] ? ` — ${PSP_PROVIDER_MAP[psp]}` : ''}).`
    });
  }

  const isPhoneMapped = /^[6-9]\d{9}$/.test(localPart);
  if (isPhoneMapped) {
    findings.push({
      code: 'PHONE_MAPPED_VPA',
      severity: 'INFO',
      message: `VPA uses a 10-digit mobile number (${localPart}). Confirm the registered bank beneficiary name before paying.`
    });
  }

  const matchedKeywords = SCAM_KEYWORDS.filter((kw) => localPart.includes(kw));
  if (matchedKeywords.length > 0) {
    score += Math.min(30, matchedKeywords.length * 15);
    addFinding(findings, threats, 'SUSPICIOUS_VPA_KEYWORDS', 'HIGH', `Payee ID contains social-engineering keywords (${matchedKeywords.join(', ')}).`, 'PHISHING_LINK');
  }

  return {
    score,
    valid: true,
    handle: localPart,
    psp,
    pspProvider: PSP_PROVIDER_MAP[psp] || (KNOWN_PSP_HANDLES.has(psp) ? 'Verified NPCI PSP' : 'Unverified PSP Handle'),
    isKnownPsp: KNOWN_PSP_HANDLES.has(psp),
    isPhoneMapped
  };
}

function inspectPhoneNumber(rawPhone: string, findings: ScanFinding[], threats: Set<string>) {
  let score = 0;
  const cleaned = String(rawPhone || '').replace(/[\s\-().]/g, '');
  let countryCode = '+91';
  let nationalNumber = cleaned;
  let numberType = 'UNKNOWN';

  if (cleaned.startsWith('+')) {
    if (cleaned.startsWith('+91')) {
      countryCode = '+91';
      nationalNumber = cleaned.slice(3);
    } else {
      const match = cleaned.match(/^(\+\d{1,3})(\d+)$/);
      countryCode = match ? match[1] : 'FOREIGN';
      nationalNumber = match ? match[2] : cleaned.slice(1);
      score += 45;
      numberType = 'INTERNATIONAL';
      addFinding(
        findings,
        threats,
        'FOREIGN_PHONE_NUMBER',
        'HIGH',
        `Non-Indian country code (${countryCode}) detected. Domestic UPI services and Indian banks do not operate via foreign numbers.`,
        'OTP_FRAUD'
      );
    }
  } else if (/^91[6-9]\d{9}$/.test(cleaned)) {
    countryCode = '+91';
    nationalNumber = cleaned.slice(2);
  } else if (/^0[6-9]\d{9}$/.test(cleaned)) {
    countryCode = '+91';
    nationalNumber = cleaned.slice(1);
  }

  if (numberType !== 'INTERNATIONAL') {
    if (/^(1800|1860)\d{5,8}$/.test(cleaned) || /^140\d{7}$/.test(cleaned)) {
      score += 35;
      numberType = cleaned.startsWith('140') ? 'TELEMARKETER_140' : 'TOLL_FREE_LURE';
      addFinding(
        findings,
        threats,
        'TOLL_FREE_OR_TELEMARKETER',
        'HIGH',
        'Toll-free / telemarketer prefix detected. Fake customer-care scammers frequently spoof support numbers to steal UPI PINs/OTPs.',
        'OTP_FRAUD'
      );
    } else if (/^[6-9]\d{9}$/.test(nationalNumber)) {
      numberType = 'INDIAN_MOBILE_UPI_ELIGIBLE';
      if (/^(\d)\1{9}$/.test(nationalNumber) || nationalNumber === '9876543210' || nationalNumber === '1234567890') {
        score += 40;
        numberType = 'SYNTHETIC_PATTERN';
        addFinding(
          findings,
          threats,
          'SYNTHETIC_PHONE_NUMBER',
          'HIGH',
          'Phone number matches a synthetic or sequential test/dummy pattern.',
          'VPA_SPOOFING'
        );
      } else {
        score += 8;
        findings.push({
          code: 'VALID_INDIAN_MOBILE',
          severity: 'INFO',
          message: `Valid 10-digit Indian mobile format (+91 ${nationalNumber}). Verify the registered UPI beneficiary name inside your app before authorizing.`
        });
      }
    } else {
      score += 35;
      numberType = 'INVALID_FORMAT';
      addFinding(
        findings,
        threats,
        'INVALID_PHONE_FORMAT',
        'HIGH',
        `Number "${rawPhone}" does not match a valid 10-digit Indian UPI mobile number.`,
        'VPA_SPOOFING'
      );
    }
  }

  return {
    score,
    phoneNumber: rawPhone,
    normalizedPhone: `${countryCode} ${nationalNumber}`,
    countryCode,
    nationalNumber,
    numberType,
    upiNumberEligible: numberType === 'INDIAN_MOBILE_UPI_ELIGIBLE'
  };
}

function inspectUrl(rawUrl: string, findings: ScanFinding[], threats: Set<string>) {
  let score = 0;
  let parsedUrl: URL | null = null;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    score += 30;
    addFinding(findings, threats, 'MALFORMED_URL', 'HIGH', 'Payment URL is malformed or obfuscated.', 'FAKE_PAYMENT_LINK');
    return { score, parsedUrl: null };
  }

  if (parsedUrl.protocol === 'http:') {
    score += 25;
    addFinding(findings, threats, 'INSECURE_HTTP', 'HIGH', 'Link uses unencrypted HTTP instead of HTTPS.', 'UNSECURE_TRANSPORT');
  }

  if (parsedUrl.username || parsedUrl.password) {
    score += 35;
    addFinding(findings, threats, 'EMBEDDED_URL_CREDENTIALS', 'CRITICAL', 'URL contains embedded username/password credentials often used to spoof trusted domains.', 'PHISHING_LINK');
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    score += 35;
    addFinding(findings, threats, 'RAW_IP_HOST', 'CRITICAL', 'Payment link points directly to a raw IP address.', 'PHISHING_LINK');
  }

  if (hostname.includes('xn--')) {
    score += 30;
    addFinding(findings, threats, 'PUNYCODE_HOMOGLYPH', 'CRITICAL', 'Domain uses punycode (possible lookalike homoglyph attack).', 'PHISHING_LINK');
  }

  if (hostname.split('.').length > 4) {
    score += 10;
    addFinding(findings, threats, 'DEEP_SUBDOMAIN', 'MEDIUM', 'Hostname uses an unusually deep subdomain structure.', 'PHISHING_LINK');
  }

  const officialDomains = new Set(['paytm.com', 'phonepe.com', 'pay.google.com', 'npci.org.in', 'bhimupi.org.in']);
  if (
    !officialDomains.has(hostname) &&
    (hostname.includes('upi') || hostname.includes('bank') || hostname.includes('paytm') || hostname.includes('phonepe') || hostname.includes('gpay'))
  ) {
    score += 10;
    addFinding(findings, threats, 'PAYMENT_BRAND_IN_DOMAIN', 'MEDIUM', 'Domain contains a payment-brand keyword; verify the exact official domain.', 'PHISHING_LINK');
  }

  if (rawUrl.length > 180) {
    score += 10;
    addFinding(findings, threats, 'LONG_OBFUSCATED_URL', 'LOW', 'URL is unusually long, which can hide redirect or phishing parameters.', 'FAKE_PAYMENT_LINK');
  }

  if (URL_SHORTENERS.has(hostname)) {
    score += 25;
    addFinding(findings, threats, 'URL_SHORTENER', 'HIGH', `Uses shortened link domain (${hostname}) which hides the real destination.`, 'FAKE_PAYMENT_LINK');
  }

  const lowerFull = rawUrl.toLowerCase();
  const hits = SCAM_KEYWORDS.filter((kw) => lowerFull.includes(kw));
  if (hits.length > 0) {
    score += Math.min(35, hits.length * 12);
    addFinding(findings, threats, 'SCAM_KEYWORDS', hits.length >= 2 ? 'CRITICAL' : 'HIGH', `Contains high-risk lure keywords: ${hits.join(', ')}.`, 'PHISHING_LINK');
  }

  const paParam = parsedUrl.searchParams.get('pa');
  if (paParam) {
    score += inspectVpa(paParam, findings, threats).score;
  }

  return { score, parsedUrl };
}

export function localScanUpi(rawInput: string, uploadedMeta?: UploadedScanMeta): ScanRecord {
  const input = String(rawInput || '').trim();
  if (!input) {
    throw new Error('Please provide a UPI URI, VPA, phone number, payment link, or QR payload.');
  }

  const findings: ScanFinding[] = [];
  const threats = new Set<string>();
  let score = 0;
  let inputType = 'UNKNOWN';
  const parsed: ScanRecord['parsed'] = {};

  if (/^upi:\/\//i.test(input)) {
    inputType = 'UPI_URI';
    const url = new URL(input.replace(/^upi:\/\//i, 'https://upi.local/'));
    const pa = url.searchParams.get('pa') || '';
    const pn = url.searchParams.get('pn') || '';
    const am = url.searchParams.get('am');
    const cu = url.searchParams.get('cu') || 'INR';
    const tn = url.searchParams.get('tn') || '';
    const mode = url.searchParams.get('mode') || '';
    const mc = url.searchParams.get('mc') || '';
    const tr = url.searchParams.get('tr') || '';

    parsed.vpa = pa;
    parsed.payeeName = pn;
    parsed.amount = am ? Number(am) : null;
    parsed.currency = cu;
    parsed.note = tn;
    parsed.mode = mode;
    if (mc) parsed.merchantCode = mc;
    if (tr) parsed.transactionRef = tr;

    if (!pa) {
      score += 35;
      addFinding(findings, threats, 'MISSING_PAYEE_VPA', 'HIGH', 'UPI URI is missing payee VPA (pa) parameter.', 'FAKE_PAYMENT_LINK');
    } else {
      const vpaInfo = inspectVpa(pa, findings, threats);
      score += vpaInfo.score;
      parsed.pspHandle = vpaInfo.psp;
      parsed.pspProvider = vpaInfo.pspProvider;
      parsed.isKnownPsp = vpaInfo.isKnownPsp;
      parsed.isPhoneMappedVpa = vpaInfo.isPhoneMapped;
    }

    if (mode === '04' || /collect|refund|cashback|kyc|claim/i.test(`${pn} ${tn}`)) {
      score += 35;
      addFinding(findings, threats, 'COLLECT_OR_REFUND_LURE', 'HIGH', 'URI uses collect/refund/lure indicators. Approving a UPI request debits your account.', 'COLLECT_TRAP');
    }

    if (parsed.amount && parsed.amount >= 10000) {
      score += 12;
      addFinding(findings, threats, 'HIGH_PRESET_AMOUNT', 'MEDIUM', `Pre-filled high transaction amount (Rs ${parsed.amount}). Verify before authorizing.`, 'FAKE_PAYMENT_LINK');
    }
  } else if (/^https?:\/\//i.test(input)) {
    inputType = 'PAYMENT_LINK';
    const { score: urlScore, parsedUrl } = inspectUrl(input, findings, threats);
    score += urlScore;
    if (parsedUrl) {
      parsed.host = parsedUrl.hostname;
      parsed.protocol = parsedUrl.protocol.replace(':', '');
      parsed.path = parsedUrl.pathname;
      if (parsedUrl.searchParams.get('pa')) parsed.vpa = parsedUrl.searchParams.get('pa') || undefined;
      if (parsedUrl.searchParams.get('pn')) parsed.payeeName = parsedUrl.searchParams.get('pn') || undefined;
      if (parsedUrl.searchParams.get('am')) parsed.amount = Number(parsedUrl.searchParams.get('am'));
    }
  } else if (input.includes('@') && !input.includes(' ')) {
    inputType = 'UPI_VPA';
    parsed.vpa = input.toLowerCase();
    const vpaInfo = inspectVpa(input, findings, threats);
    score += vpaInfo.score;
    parsed.vpaUser = vpaInfo.handle;
    parsed.pspHandle = vpaInfo.psp;
    parsed.pspProvider = vpaInfo.pspProvider;
    parsed.isKnownPsp = vpaInfo.isKnownPsp;
    parsed.isPhoneMappedVpa = vpaInfo.isPhoneMapped;
  } else if (/^\+?[\d\s\-()]{7,18}$/.test(input)) {
    inputType = 'PHONE_NUMBER';
    const phoneInfo = inspectPhoneNumber(input, findings, threats);
    score += phoneInfo.score;
    Object.assign(parsed, phoneInfo);
  } else {
    inputType = 'TEXT_OR_SMS';
    const lower = input.toLowerCase();
    const hits = SCAM_KEYWORDS.filter((kw) => lower.includes(kw));
    if (hits.length > 0) {
      score += Math.min(45, hits.length * 15);
      addFinding(findings, threats, 'SCAM_TEXT_PATTERNS', 'HIGH', `Message contains common UPI fraud keywords: ${hits.join(', ')}.`, 'PHISHING_LINK');
    }
    const urlMatch = input.match(/https?:\/\/[^\s]+/i);
    if (urlMatch) {
      score += inspectUrl(urlMatch[0], findings, threats).score;
      parsed.extractedUrl = urlMatch[0];
    }
    const vpaMatch = input.match(/[a-z0-9._-]+@[a-z0-9.-]+/i);
    if (vpaMatch) {
      parsed.vpa = vpaMatch[0];
      const vpaInfo = inspectVpa(vpaMatch[0], findings, threats);
      score += vpaInfo.score;
      parsed.pspHandle = vpaInfo.psp;
      parsed.pspProvider = vpaInfo.pspProvider;
    }
    const phoneMatch = input.match(/(?:\+?\d{1,3}[\s-]?)?(?:0?[6-9]\d{9}|1[48]0\d{7})/);
    if (phoneMatch) {
      const phoneInfo = inspectPhoneNumber(phoneMatch[0], findings, threats);
      score += phoneInfo.score;
      parsed.phoneNumber = phoneInfo.phoneNumber;
      parsed.normalizedPhone = phoneInfo.normalizedPhone;
      parsed.numberType = phoneInfo.numberType;
    }
    if (hits.length === 0 && !urlMatch && !vpaMatch && !phoneMatch) {
      score += 15;
      addFinding(findings, threats, 'UNSTRUCTURED_INPUT', 'LOW', 'Input is not a standard UPI URI, VPA, phone number, or payment URL.', null);
    }
  }

  if (uploadedMeta && typeof uploadedMeta === 'object') {
    parsed.decodedType = inputType;
    if (uploadedMeta.source === 'QR_IMAGE') {
      inputType = 'QR_IMAGE';
    }
  }

  const finalScore = clampScore(score);
  const riskLevel = classifyRiskLevel(finalScore);
  const recommendations: Record<'HIGH' | 'MEDIUM' | 'LOW', string> = {
    HIGH: 'Stop and independently verify the request. Do NOT enter your UPI PIN or click suspicious links.',
    MEDIUM: 'Verify the request before proceeding. Double-check payee name, VPA handle, and exact amount inside your official UPI app.',
    LOW: 'No basic warning pattern detected. Still confirm the displayed payee name matches before entering your UPI PIN.'
  };

  const record: ScanRecord = {
    id: nextId('scan'),
    input,
    inputType,
    riskScore: finalScore,
    riskLevel,
    threatCategories: Array.from(threats),
    findings,
    parsed,
    uploadedMeta: uploadedMeta || null,
    safeToProceed: finalScore < 30,
    recommendedAction: recommendations[riskLevel],
    createdAt: new Date().toISOString()
  };

  const store = loadStore();
  store.scans = [record, ...store.scans.filter((s) => s.id !== record.id)].slice(0, 100);
  persistStore(store);
  return record;
}

export function localAssessTransaction(payload: Record<string, unknown>): TransactionAssessment {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Transaction amount must be a positive number.');
  }

  const baselineAvgAmount = Number(payload.baselineAvgAmount) > 0 ? Number(payload.baselineAvgAmount) : 1500;
  const transactionType = String(payload.transactionType || 'DIRECT_VPA');
  const payeeTrust = String(payload.payeeTrust || 'NEW_UNKNOWN');
  const networkType = String(payload.networkType || 'CELLULAR');
  const authMethod = String(payload.authMethod || 'UPI_PIN_ONLY');
  const payeeVpa = payload.payeeVpa ? String(payload.payeeVpa) : '';

  const otpRequested = Boolean(payload.otpRequested);
  const urgencyPressure = Boolean(payload.urgencyPressure);
  const screenShareActive = Boolean(payload.screenShareActive);
  const rootedDevice = Boolean(payload.rootedDevice);

  let risk = 0;
  let protectionScore = 100;
  const flags: string[] = [];
  const explanation: string[] = [];

  if (payeeVpa) {
    const findings: ScanFinding[] = [];
    const threats = new Set<string>();
    const vpaScore = inspectVpa(payeeVpa, findings, threats).score;
    if (vpaScore >= 25) {
      risk += Math.round(vpaScore * 0.4);
      flags.push('SUSPICIOUS_PAYEE_VPA');
      explanation.push('Payee VPA flagged during static check.');
    }
  }

  const ratio = amount / baselineAvgAmount;
  if (ratio >= 5) {
    risk += 24;
    flags.push('AMOUNT_ANOMALY');
    explanation.push(`Amount (Rs ${amount}) is ${ratio.toFixed(1)}x higher than your typical baseline (Rs ${baselineAvgAmount}).`);
  } else if (ratio >= 2.5) {
    risk += 12;
    flags.push('ELEVATED_AMOUNT');
    explanation.push('Amount is noticeably above your usual transaction baseline.');
  }

  if (transactionType === 'COLLECT_REQUEST') {
    risk += 18;
    flags.push('COLLECT_REQUEST_RISK');
    explanation.push('Collect requests carry higher social-engineering risk than user-initiated transfers.');
  } else if (transactionType === 'PAYMENT_LINK') {
    risk += 14;
    flags.push('EXTERNAL_PAYMENT_LINK');
  }

  if (payeeTrust === 'NEW_UNKNOWN') {
    risk += 14;
    flags.push('UNVERIFIED_PAYEE');
  } else if (payeeTrust === 'TRUSTED_CONTACT' || payeeTrust === 'VERIFIED_MERCHANT') {
    risk -= 8;
  }

  if (networkType === 'PUBLIC_WIFI') {
    risk += 16;
    protectionScore -= 22;
    flags.push('PUBLIC_WIFI');
    explanation.push('Unsecured public Wi-Fi increases interception and MITM exposure.');
  } else if (networkType === 'VPN_PROXY') {
    risk += 8;
    protectionScore -= 8;
    flags.push('ANONYMIZED_NETWORK');
  }

  if (authMethod === 'NO_MFA') {
    risk += 20;
    protectionScore -= 35;
    flags.push('WEAK_AUTHENTICATION');
    explanation.push('Multi-factor authentication is disabled.');
  } else if (authMethod === 'UPI_PIN_ONLY') {
    risk += 6;
    protectionScore -= 12;
  } else if (authMethod === 'BIOMETRIC_MFA') {
    risk -= 6;
  }

  if (otpRequested) {
    risk += 30;
    protectionScore -= 25;
    flags.push('OTP_FRAUD_INDICATOR');
    explanation.push('Legitimate UPI payments never require sharing an OTP with another person.');
  }

  if (screenShareActive) {
    risk += 32;
    protectionScore -= 30;
    flags.push('SCREEN_SHARE_ACTIVE');
    explanation.push('Active remote/screen-sharing session detected — strong unauthorized access indicator.');
  }

  if (urgencyPressure) {
    risk += 16;
    flags.push('URGENCY_SOCIAL_ENGINEERING');
    explanation.push('Urgency or account-suspension pressure is a hallmark of phishing/OTP fraud.');
  }

  if (rootedDevice) {
    risk += 20;
    protectionScore -= 25;
    flags.push('COMPROMISED_DEVICE');
    explanation.push('Rooted or jailbroken device weakens UPI app keystore & device binding.');
  }

  const finalRisk = clampScore(risk);
  const finalProtection = clampScore(protectionScore);
  const riskLevel = classifyRiskLevel(finalRisk);
  let recommendation = 'APPROVE';
  if (finalRisk >= 65) recommendation = 'BLOCK_TRANSACTION';
  else if (finalRisk >= 30) recommendation = 'VERIFY_WITH_MFA';

  const record: TransactionAssessment = {
    id: nextId('tx'),
    payeeVpa: payeeVpa || 'unknown@upi',
    amount,
    baselineAvgAmount,
    transactionType,
    payeeTrust,
    networkType,
    authMethod,
    otpRequested,
    urgencyPressure,
    screenShareActive,
    rootedDevice,
    riskScore: finalRisk,
    riskLevel,
    protectionScore: finalProtection,
    recommendation,
    flags,
    explanation: explanation.length > 0
      ? explanation
      : ['Transaction aligns with normal baseline behavior and strong encryption/MFA posture.'],
    createdAt: new Date().toISOString()
  };

  const store = loadStore();
  store.assessments = [record, ...store.assessments.filter((a) => a.id !== record.id)].slice(0, 100);
  persistStore(store);
  return record;
}

export function localListScans(): ScanRecord[] {
  return loadStore().scans;
}

export function localListTransactions(): TransactionAssessment[] {
  return loadStore().assessments;
}

export function localListIncidents(): IncidentRecord[] {
  return loadStore().incidents;
}

export function localCreateIncident(payload: Record<string, unknown>): IncidentRecord {
  const title = String(payload.title || '').trim();
  const description = String(payload.description || '').trim();
  if (!title || !description) {
    throw new Error('Incident title and description are required.');
  }
  const record: IncidentRecord = {
    id: nextId('inc'),
    title,
    category: String(payload.category || 'Phishing & Fake Payment Links'),
    vpaOrUrl: payload.vpaOrUrl ? String(payload.vpaOrUrl).trim() : '',
    amountAtRisk: Number(payload.amountAtRisk) || 0,
    description,
    severity: String(payload.severity || 'HIGH'),
    status: 'REPORTED',
    reportedBy: String(payload.reportedBy || 'Security Analyst / User'),
    evidenceUrl: payload.evidenceUrl ? String(payload.evidenceUrl) : '',
    evidenceName: payload.evidenceName ? String(payload.evidenceName) : '',
    createdAt: new Date().toISOString()
  };
  const store = loadStore();
  store.incidents = [record, ...store.incidents].slice(0, 100);
  persistStore(store);
  return record;
}

export function localUpdateIncidentStatus(id: string, status: string): IncidentRecord | null {
  const store = loadStore();
  const idx = store.incidents.findIndex((i) => i.id === id);
  if (idx === -1) return null;
  store.incidents[idx] = { ...store.incidents[idx], status };
  persistStore(store);
  return store.incidents[idx];
}

export function localSaveScanRecord(record: ScanRecord) {
  const store = loadStore();
  store.scans = [record, ...store.scans.filter((s) => s.id !== record.id)].slice(0, 100);
  persistStore(store);
}

export function localSaveTxRecord(record: TransactionAssessment) {
  const store = loadStore();
  store.assessments = [record, ...store.assessments.filter((a) => a.id !== record.id)].slice(0, 100);
  persistStore(store);
}

export function localSaveIncidentRecord(record: IncidentRecord) {
  const store = loadStore();
  store.incidents = [record, ...store.incidents.filter((i) => i.id !== record.id)].slice(0, 100);
  persistStore(store);
}

export function localGetAwareness(): AwarenessResponse {
  const store = loadStore();
  return {
    modules: AWARENESS_MODULES,
    quiz: QUIZ_QUESTIONS.map(({ id, question, options }) => ({ id, question, options })),
    checklist: store.checklist
  };
}

export function localToggleChecklist(id: string, completed: boolean): ChecklistItem[] {
  const store = loadStore();
  store.checklist = store.checklist.map((item) =>
    item.id === id ? { ...item, completed } : item
  );
  persistStore(store);
  return store.checklist;
}

export function localEvaluateQuiz(answers: Record<string, number>) {
  let correctCount = 0;
  const details = QUIZ_QUESTIONS.map((q) => {
    const selectedIndex = Number(answers[q.id]);
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      id: q.id,
      selectedIndex: Number.isNaN(selectedIndex) ? null : selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation
    };
  });

  return {
    correctCount,
    totalQuestions: QUIZ_QUESTIONS.length,
    scorePercent: Math.round((correctCount / QUIZ_QUESTIONS.length) * 100),
    details
  };
}

export function localBuildDashboardMetrics(
  scansInput?: ScanRecord[],
  assessmentsInput?: TransactionAssessment[],
  incidentsInput?: IncidentRecord[],
  checklistInput?: ChecklistItem[]
): DashboardMetricsResponse {
  const store = loadStore();
  const scans = scansInput ?? store.scans;
  const assessments = assessmentsInput ?? store.assessments;
  const incidents = incidentsInput ?? store.incidents;
  const checklist = checklistInput ?? store.checklist;

  const totalScans = scans.length;
  const totalAssessments = assessments.length;
  const highRiskScans = scans.filter((s) => s.riskLevel === 'HIGH' || s.riskLevel === 'CRITICAL').length;
  const blockedOrFlaggedTx = assessments.filter((a) => a.riskLevel === 'HIGH' || a.riskLevel === 'CRITICAL').length;

  const avgScanRisk = totalScans
    ? Math.round(scans.reduce((acc, s) => acc + s.riskScore, 0) / totalScans)
    : 0;
  const avgTxRisk = totalAssessments
    ? Math.round(assessments.reduce((acc, a) => acc + a.riskScore, 0) / totalAssessments)
    : 0;
  const avgProtectionScore = totalAssessments
    ? Math.round(assessments.reduce((acc, a) => acc + (a.protectionScore ?? 80), 0) / totalAssessments)
    : 0;

  const attackBreakdown: Record<string, number> = {
    'Phishing Links': scans.filter((s) => (s.threatCategories || []).includes('PHISHING_LINK')).length,
    'Fake Payment Links': scans.filter((s) => (s.threatCategories || []).includes('FAKE_PAYMENT_LINK')).length,
    'VPA Spoofing': scans.filter((s) => (s.threatCategories || []).includes('VPA_SPOOFING')).length,
    'Collect / Refund Traps': scans.filter((s) => (s.threatCategories || []).includes('COLLECT_TRAP')).length,
    'OTP, Phone & Screen-Share Fraud':
      scans.filter((s) => (s.threatCategories || []).includes('OTP_FRAUD')).length +
      assessments.filter((a) =>
        (a.flags || []).some((f) => f === 'OTP_FRAUD_INDICATOR' || f === 'SCREEN_SHARE_ACTIVE')
      ).length
  };

  const checklistCompleted = checklist.filter((c) => c.completed).length;
  const hygienePercent = checklist.length ? Math.round((checklistCompleted / checklist.length) * 100) : 0;

  return {
    project: {
      title: 'Security Assessment of UPI-Based Payment Ecosystem',
      institution: 'SIMATS Engineering — Tech Star Summit 2026',
      studentName: 'A. Aadi Kesava Reddy',
      projectGuide: 'Dr. Anitha',
      registerNumber: '192365072',
      methodologyStages: [
        'UPI Phishing & URI Parsing',
        'VPA Handle & Typosquat Verification',
        'Weighted Behavioral & MFA Scoring',
        'Cloud Firestore Security Sync'
      ]
    },
    summary: {
      totalScans,
      totalAssessments,
      totalIncidents: incidents.length,
      threatsDetected: highRiskScans + blockedOrFlaggedTx,
      avgScanRisk,
      avgTxRisk,
      avgProtectionScore,
      hygienePercent
    },
    attackBreakdown,
    protectionComparison: [
      { label: 'Encryption + Biometric MFA + Secure Gateway', accuracyScore: 96 },
      { label: 'AI Anomaly Detection + UPI PIN', accuracyScore: 89 },
      { label: 'Standard UPI PIN Only', accuracyScore: 71 },
      { label: 'Unverified Link / Public Wi-Fi', accuracyScore: 38 }
    ],
    recentAlerts: [
      ...scans
        .filter((s) => s.riskScore >= 65)
        .slice(0, 4)
        .map((s) => ({
          id: s.id,
          source: 'SCANNER',
          label: s.input,
          riskScore: s.riskScore,
          riskLevel: s.riskLevel,
          createdAt: s.createdAt
        })),
      ...assessments
        .filter((a) => a.riskScore >= 65)
        .slice(0, 4)
        .map((a) => ({
          id: a.id,
          source: 'TRANSACTION',
          label: `${a.payeeVpa} (Rs ${a.amount})`,
          riskScore: a.riskScore,
          riskLevel: a.riskLevel,
          createdAt: a.createdAt
        }))
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)
  };
}
