const KNOWN_PSP_HANDLES = new Set([
  'oksbi', 'okicici', 'okhdfcbank', 'okaxis',
  'ybl', 'ibl', 'axl',
  'paytm', 'ptyes', 'ptaxis', 'pthdfc', 'ptsbi',
  'apl', 'rapl', 'yapl',
  'upi', 'sbi', 'icici', 'hdfcbank', 'axisbank', 'kotak',
  'airtel', 'jio'
]);

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at'
]);

const SCAM_KEYWORDS = [
  'kyc', 'reward', 'cashback', 'prize', 'lottery', 'winner', 'refund', 'claim',
  'verify', 'suspend', 'blocked', 'urgent', 'otp', 'pin', 'support-desk', 'customer-care'
];

export function classifyRisk(score) {
  if (score >= 65) return 'HIGH';
  if (score >= 30) return 'MEDIUM';
  return 'LOW';
}

export function getRiskRecommendation(level) {
  if (level === 'HIGH') {
    return 'Stop and independently verify the request. Do not enter your UPI PIN, OTP, or open unverified payment links.';
  }
  if (level === 'MEDIUM') {
    return 'Verify the request before proceeding. Double-check the exact domain, payee name, and VPA inside your official UPI app.';
  }
  return 'No basic warning pattern was detected. Still confirm the registered beneficiary name in your UPI app before authorizing.';
}

export function analyzeUrlRuleEngine(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) {
    throw new Error('Enter a payment URL, UPI URI, or UPI ID to scan.');
  }

  let score = 0;
  const reasons = [];
  const indicators = [];
  const parsed = {};

  if (/^upi:\/\//i.test(raw)) {
    const normalized = raw.replace(/^upi:\/\//i, 'https://upi.local/');
    const u = new URL(normalized);
    const pa = (u.searchParams.get('pa') || '').trim().toLowerCase();
    const pn = u.searchParams.get('pn') || '';
    const am = u.searchParams.get('am') || '';
    const tn = u.searchParams.get('tn') || '';
    const mode = u.searchParams.get('mode') || '';

    parsed.type = 'UPI_URI';
    parsed.vpa = pa;
    parsed.payeeName = pn;
    parsed.amount = am;

    if (!pa || !pa.includes('@')) {
      score += 35;
      reasons.push('UPI payment URI is missing a valid payee VPA (pa).');
      indicators.push('MISSING_VPA');
    } else {
      const [, psp = ''] = pa.split('@');
      if (!KNOWN_PSP_HANDLES.has(psp)) {
        score += 22;
        reasons.push(`PSP handle "@${psp}" is not in the standard verified NPCI handle list.`);
        indicators.push('UNVERIFIED_PSP');
      }
    }

    if (mode === '04' || /collect|refund|cashback|kyc|claim/i.test(`${pn} ${tn} ${pa}`)) {
      score += 35;
      reasons.push('UPI URI includes collect or refund-lure language. Approving a UPI request debits money.');
      indicators.push('COLLECT_OR_REFUND_LURE');
    }

    if (Number(am) >= 10000) {
      score += 12;
      reasons.push(`Pre-filled high transaction amount (Rs ${am}).`);
      indicators.push('HIGH_PRESET_AMOUNT');
    }
  } else if (raw.includes('@') && !raw.includes(' ') && !/^https?:\/\//i.test(raw)) {
    const clean = raw.toLowerCase();
    const [local = '', psp = ''] = clean.split('@');
    parsed.type = 'UPI_VPA';
    parsed.vpa = clean;

    if (!KNOWN_PSP_HANDLES.has(psp)) {
      score += 22;
      reasons.push(`PSP handle "@${psp}" is not in the standard verified NPCI handle list.`);
      indicators.push('UNVERIFIED_PSP');
    }
    const kwHits = SCAM_KEYWORDS.filter((kw) => local.includes(kw));
    if (kwHits.length > 0) {
      score += Math.min(35, kwHits.length * 15);
      reasons.push(`Payee handle contains suspicious social-engineering keywords: ${kwHits.join(', ')}.`);
      indicators.push('SUSPICIOUS_KEYWORDS');
    }
  } else {
    let url;
    try {
      url = new URL(raw);
    } catch {
      return {
        score: 85,
        level: 'HIGH',
        reasons: ['The supplied value is not a valid HTTPS URL, UPI URI, or VPA format.'],
        indicators: ['MALFORMED_URL'],
        parsed: { type: 'INVALID_URL' },
        recommendation: getRiskRecommendation('HIGH')
      };
    }

    parsed.type = 'URL';
    parsed.hostname = url.hostname.toLowerCase();
    parsed.protocol = url.protocol.replace(':', '');

    const host = parsed.hostname;
    if (url.protocol !== 'https:') {
      score += 25;
      reasons.push('The link does not use encrypted HTTPS transport.');
      indicators.push('NO_HTTPS');
    }
    if (url.username || url.password) {
      score += 35;
      reasons.push('The URL contains embedded credentials (user:pass@host) often used for spoofing.');
      indicators.push('EMBEDDED_CREDENTIALS');
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      score += 35;
      reasons.push('The URL points directly to a raw IPv4 address instead of a verified bank domain.');
      indicators.push('RAW_IP_HOST');
    }
    if (host.includes('xn--')) {
      score += 30;
      reasons.push('The hostname uses punycode/IDN encoding, which can disguise lookalike characters.');
      indicators.push('PUNYCODE_DOMAIN');
    }
    if (host.split('.').length > 4) {
      score += 10;
      reasons.push('The hostname uses an unusually deep subdomain hierarchy.');
      indicators.push('DEEP_SUBDOMAIN');
    }
    if (URL_SHORTENERS.has(host)) {
      score += 25;
      reasons.push(`The URL uses a link shortener (${host}) that hides the true destination.`);
      indicators.push('URL_SHORTENER');
    }
    const officialDomains = new Set(['paytm.com', 'phonepe.com', 'pay.google.com', 'npci.org.in', 'bhimupi.org.in']);
    if (
      !officialDomains.has(host) &&
      (host.includes('upi') || host.includes('bank') || host.includes('paytm') || host.includes('phonepe') || host.includes('gpay'))
    ) {
      score += 10;
      reasons.push('The domain contains a payment-brand keyword; verify that it is an official institution domain.');
      indicators.push('BRAND_KEYWORD_DOMAIN');
    }
    if (url.href.length > 180) {
      score += 10;
      reasons.push('The URL is unusually long (> 180 characters), which can obscure redirect parameters.');
      indicators.push('LONG_URL');
    }

    const lowerHref = url.href.toLowerCase();
    const hits = SCAM_KEYWORDS.filter((kw) => lowerHref.includes(kw));
    if (hits.length > 0) {
      score += Math.min(35, hits.length * 12);
      reasons.push(`Detected suspicious lure keywords in URL: ${hits.join(', ')}.`);
      indicators.push('SCAM_KEYWORDS');
    }

    const paParam = url.searchParams.get('pa');
    if (paParam && paParam.includes('@')) {
      const [, psp = ''] = paParam.toLowerCase().split('@');
      if (psp && !KNOWN_PSP_HANDLES.has(psp)) {
        score += 20;
        reasons.push(`Embedded payee VPA "@${psp}" is not in the standard verified PSP handle list.`);
        indicators.push('UNVERIFIED_PSP');
      }
    }
  }

  if (reasons.length === 0) {
    reasons.push('No basic warning pattern was detected in the supplied input.');
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const level = classifyRisk(finalScore);
  return {
    score: finalScore,
    level,
    reasons,
    indicators,
    parsed,
    recommendation: getRiskRecommendation(level)
  };
}

export function analyzeTransactionRuleEngine(payload) {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Enter a valid positive transaction amount.');
  }

  let score = 0;
  const reasons = [];
  const indicators = [];

  if (amount >= 50000) {
    score += 25;
    reasons.push(`High transaction amount (Rs ${amount.toLocaleString('en-IN')}) increases potential financial impact.`);
    indicators.push('HIGH_AMOUNT');
  } else if (amount >= 10000) {
    score += 12;
    reasons.push(`Elevated transaction amount (Rs ${amount.toLocaleString('en-IN')}) warrants careful beneficiary verification.`);
    indicators.push('ELEVATED_AMOUNT');
  }

  if (payload.isNewPayee) {
    score += 25;
    reasons.push('Payee is marked as a new recipient with no prior verified payment history.');
    indicators.push('NEW_PAYEE');
  }

  if (payload.unknownContact) {
    score += 25;
    reasons.push('Payment request originated from an unknown or unverified contact.');
    indicators.push('UNKNOWN_CONTACT');
  }

  if (payload.urgentRequest) {
    score += 30;
    reasons.push('Sender applied artificial urgency or account-suspension pressure (common social-engineering tactic).');
    indicators.push('URGENT_REQUEST');
  }

  if (payload.suspiciousRequest) {
    score += 25;
    reasons.push('Suspicious collect/refund/prize wording was flagged on the payment request.');
    indicators.push('SUSPICIOUS_REQUEST');
  }

  if (reasons.length === 0) {
    reasons.push('No selected risk indicators were triggered for this transaction scenario.');
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const level = classifyRisk(finalScore);
  const actions =
    level === 'HIGH'
      ? [
          'Stop the transaction immediately and do NOT enter your UPI PIN.',
          'Independently verify the recipient using a known official phone number.',
          'Never share OTPs or install remote screen-sharing applications.'
        ]
      : level === 'MEDIUM'
      ? [
          'Verify the registered bank beneficiary name displayed inside your official UPI app.',
          'Confirm via direct call before sending funds to a new contact.',
          'Check that you are sending money, not approving an incoming Collect request.'
        ]
      : [
          'Confirm the merchant or contact name and exact amount before authorizing.',
          'Only authorize transactions using your official bank/UPI application.'
        ];

  return {
    score: finalScore,
    level,
    reasons,
    indicators,
    recommendedActions: actions,
    recommendation: getRiskRecommendation(level)
  };
}
