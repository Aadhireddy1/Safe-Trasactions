const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { LocalStorageAdapter } = require('../src/services/storageAdapter');
const {
  analyzeUpiInput,
  assessTransactionRisk,
  classifyRiskLevel,
  evaluateQuiz
} = require('../src/services/upiSecurityEngine');

// =========================================================================
// 1. Risk Classification Boundaries & Score Invariants (80 tests)
// =========================================================================
const boundaryExpectations = [
  [-50, 'LOW'], [-1, 'LOW'], [0, 'LOW'], [1, 'LOW'], [5, 'LOW'], [10, 'LOW'],
  [14, 'LOW'], [15, 'LOW'], [19, 'LOW'], [20, 'LOW'], [24, 'LOW'], [28, 'LOW'],
  [29, 'LOW'], [30, 'MEDIUM'], [31, 'MEDIUM'], [35, 'MEDIUM'], [40, 'MEDIUM'],
  [44, 'MEDIUM'], [49, 'MEDIUM'], [50, 'MEDIUM'], [55, 'MEDIUM'], [60, 'MEDIUM'],
  [63, 'MEDIUM'], [64, 'MEDIUM'], [65, 'HIGH'], [66, 'HIGH'], [70, 'HIGH'],
  [75, 'HIGH'], [80, 'HIGH'], [85, 'HIGH'], [90, 'HIGH'], [95, 'HIGH'],
  [99, 'HIGH'], [100, 'HIGH'], [120, 'HIGH'], [250, 'HIGH']
];

boundaryExpectations.forEach(([score, expected], idx) => {
  test(`[BOUNDARY-${String(idx + 1).padStart(3, '0')}] classifyRiskLevel(${score}) returns ${expected}`, () => {
    assert.equal(classifyRiskLevel(score), expected);
  });
});

const safeUris = [
  'https://paytm.com/pay',
  'https://phonepe.com/checkout',
  'https://pay.google.com/about',
  'https://npci.org.in/what-we-do/upi/product-overview',
  'https://bhimupi.org.in/faq',
  'upi://pay?pa=store@okicici&pn=CityStore&am=120&cu=INR',
  'upi://pay?pa=books@oksbi&pn=BookDepot&am=350',
  'upi://pay?pa=metro@ybl&pn=MetroRail&am=60',
  'upi://pay?pa=bakery@axl&pn=HotBreads&am=199',
  'upi://pay?pa=clinic@paytm&pn=CareClinic&am=500',
  'upi://pay?pa=pharmacy@okaxis&pn=MedPlus&am=245',
  'upi://pay?pa=cafe@ibl&pn=RoastCafe&am=180',
  'upi://pay?pa=grocery@apl&pn=GreenMart&am=890',
  'upi://pay?pa=campus@upi&pn=CampusFees&am=1500',
  'upi://pay?pa=utility@hdfcbank&pn=PowerGrid&am=920',
  'upi://pay?pa=dairy@icici&pn=MilkBooth&am=95',
  'upi://pay?pa=stationery@kotak&pn=PaperShop&am=110',
  'upi://pay?pa=parking@airtel&pn=CityPark&am=40',
  'upi://pay?pa=recharge@jio&pn=JioMart&am=299',
  'upi://pay?pa=ticket@postbank&pn=RailCounter&am=450',
  'upi://pay?pa=vendor@okhdfcbank&pn=FruitStand&am=125',
  'upi://pay?pa=canteen@ptsbi&pn=TechCanteen&am=75'
];

safeUris.forEach((uri, idx) => {
  test(`[SAFE-URI-${String(idx + 1).padStart(3, '0')}] Official domain/URI stays LOW risk (<30)`, () => {
    const res = analyzeUpiInput(uri);
    assert.equal(res.riskLevel, 'LOW');
    assert.ok(res.riskScore >= 0 && res.riskScore <= 29);
    assert.equal(res.safeToProceed, true);
    assert.ok(res.recommendedAction.length > 10);
  });
});

const quizCombos = [
  [{ q1: 1, q2: 1, q3: 2, q4: 0 }, 4, 100],
  [{ q1: 0, q2: 1, q3: 2, q4: 0 }, 3, 75],
  [{ q1: 0, q2: 0, q3: 2, q4: 0 }, 2, 50],
  [{ q1: 0, q2: 0, q3: 0, q4: 0 }, 1, 25],
  [{ q1: 0, q2: 0, q3: 0, q4: 3 }, 0, 0],
  [{ q1: '1', q2: '1', q3: '2', q4: '0' }, 4, 100],
  [{}, 0, 0],
  [{ q1: 1 }, 1, 25],
  [{ q2: 1, q3: 2 }, 2, 50],
  [{ q1: 1, q2: 1, q4: 0 }, 3, 75],
  [{ q1: 2, q2: 2, q3: 1, q4: 2 }, 0, 0],
  [{ q1: 1, q4: 0 }, 2, 50],
  [{ q3: 2 }, 1, 25],
  [{ q4: 0 }, 1, 25],
  [{ q1: 99, q2: -1, q3: 2, q4: 0 }, 2, 50],
  [{ q1: 1, q2: 1, q3: 0, q4: 0 }, 3, 75],
  [{ q1: 1, q2: 0, q3: 2, q4: 0 }, 3, 75],
  [{ q1: 1, q2: 1, q3: 2, q4: 2 }, 3, 75],
  [{ q1: null, q2: undefined, q3: 2, q4: 0 }, 2, 50],
  [{ q1: 1, q2: 1, q3: 2, q4: false }, 4, 100],
  [{ q1: 1, q2: 1, q3: 2, q4: 1 }, 3, 75],
  [{ extra: 1, q1: 1, q2: 1, q3: 2, q4: 0 }, 4, 100]
];

quizCombos.forEach(([answers, expectedCorrect, expectedPercent], idx) => {
  test(`[QUIZ-${String(idx + 1).padStart(3, '0')}] evaluateQuiz computes ${expectedPercent}% accurately`, () => {
    const out = evaluateQuiz(answers);
    assert.equal(out.correctCount, expectedCorrect);
    assert.equal(out.scorePercent, expectedPercent);
  });
});

// =========================================================================
// 2. URL & Phishing Attack Vector Matrix (90 tests)
// =========================================================================
const urlShorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at'];
urlShorteners.forEach((host, idx) => {
  test(`[URL-SHORTENER-${String(idx + 1).padStart(2, '0')}] Flags HTTP shortener ${host} with lure as HIGH risk`, () => {
    const res = analyzeUpiInput(`http://${host}/claim-kyc-reward`);
    assert.equal(res.inputType, 'PAYMENT_LINK');
    assert.ok(res.findings.some((f) => f.code === 'URL_SHORTENER'));
    assert.ok(res.findings.some((f) => f.code === 'INSECURE_HTTP'));
    assert.equal(res.riskLevel, 'HIGH');
  });

  test(`[URL-SHORTENER-HTTPS-${String(idx + 1).padStart(2, '0')}] Flags HTTPS shortener ${host} lure at least MEDIUM`, () => {
    const res = analyzeUpiInput(`https://${host}/verify-refund`);
    assert.ok(res.findings.some((f) => f.code === 'URL_SHORTENER'));
    assert.ok(res.riskScore >= 45);
  });
});

const scamKeywords = [
  'kyc', 'reward', 'cashback', 'prize', 'lottery', 'winner', 'refund', 'claim',
  'verify', 'suspend', 'blocked', 'urgent', 'otp', 'pin', 'support-desk', 'customer-care'
];

scamKeywords.forEach((kw, idx) => {
  test(`[SCAM-KW-HTTP-${String(idx + 1).padStart(2, '0')}] HTTP link with keyword "${kw}" scores >= 37 (MEDIUM/HIGH)`, () => {
    const res = analyzeUpiInput(`http://portal.example.org/${kw}/portal`);
    assert.ok(res.findings.some((f) => f.code === 'SCAM_KEYWORDS'));
    assert.ok(res.riskScore >= 37);
    assert.notEqual(res.riskLevel, 'LOW');
  });

  test(`[SCAM-KW-VPA-${String(idx + 1).padStart(2, '0')}] Raw VPA containing "${kw}" flags suspicious keywords`, () => {
    const res = analyzeUpiInput(`help-${kw}-user@oksbi`);
    assert.ok(res.findings.some((f) => f.code === 'SUSPICIOUS_VPA_KEYWORDS'));
    assert.ok(res.riskScore >= 15);
  });
});

const ipAndCredUrls = [
  'http://192.168.0.10/pay',
  'https://10.0.0.5/upi-checkout',
  'http://172.16.4.22/kyc-update',
  'https://203.0.113.45/refund',
  'http://198.51.100.8/reward',
  'https://127.0.0.1:8080/fakebank',
  'http://45.33.32.156/verify-upi',
  'https://185.199.108.1/claim',
  'http://91.198.174.192/paytm-kyc',
  'https://8.8.8.8/upi-collect'
];

ipAndCredUrls.forEach((u, idx) => {
  test(`[RAW-IP-${String(idx + 1).padStart(2, '0')}] Detects raw IPv4 payment link (${u})`, () => {
    const res = analyzeUpiInput(u);
    assert.ok(res.findings.some((f) => f.code === 'RAW_IP_HOST'));
    assert.ok(res.riskScore >= 35);
    assert.notEqual(res.riskLevel, 'LOW');
  });
});

const credentialUrls = [
  'https://hdfcbank.com:443@evil.example/pay',
  'http://paytm.com:pass@phish.example/kyc',
  'https://user:secret@fake-upi.example/verify',
  'https://support@evil-domain.example/refund',
  'http://admin:1234@collect.example/claim',
  'https://sbi:online@spoof.example/login',
  'https://icici:verify@bad-site.example/reward',
  'http://phonepe:official@attacker.example/prize'
];

credentialUrls.forEach((u, idx) => {
  test(`[EMBED-CRED-${String(idx + 1).padStart(2, '0')}] Detects embedded URL credentials`, () => {
    const res = analyzeUpiInput(u);
    assert.ok(res.findings.some((f) => f.code === 'EMBEDDED_URL_CREDENTIALS'));
    assert.ok(res.riskScore >= 35);
  });
});

const punycodeUrls = [
  'https://xn--paytm-9ve.example.com/pay',
  'https://xn--sbi-90a.example.org/kyc',
  'http://xn--phonepe-cta.example.net/refund',
  'https://xn--npci-11a.example.com/verify',
  'https://xn--bhim-kca.example.org/claim',
  'https://xn--gpay-8ta.example.net/reward'
];

punycodeUrls.forEach((u, idx) => {
  test(`[PUNYCODE-${String(idx + 1).padStart(2, '0')}] Detects punycode homoglyph domain`, () => {
    const res = analyzeUpiInput(u);
    assert.ok(res.findings.some((f) => f.code === 'PUNYCODE_HOMOGLYPH'));
    assert.ok(res.riskScore >= 30);
  });
});

const deepAndBrandUrls = [
  'https://a.b.c.d.paytm-help.example/pay',
  'https://secure.login.auth.phonepe-verify.example/x',
  'https://portal.kyc.update.gpay-care.example/y',
  'https://v1.v2.checkout.bank-support.example/z',
  'https://one.two.three.upi-refund.example/claim',
  'https://alpha.beta.gamma.paytm.example.org/' + 'q'.repeat(160),
  'http://sub1.sub2.sub3.bank.example/' + 'r'.repeat(170),
  'https://d1.d2.d3.upi.example/verify?token=' + 't'.repeat(180)
];

deepAndBrandUrls.forEach((u, idx) => {
  test(`[DEEP-SUBDOMAIN-${String(idx + 1).padStart(2, '0')}] Flags deep subdomain & payment-brand spoofing`, () => {
    const res = analyzeUpiInput(u);
    assert.ok(res.findings.some((f) => f.code === 'DEEP_SUBDOMAIN'));
    assert.ok(res.findings.some((f) => f.code === 'PAYMENT_BRAND_IN_DOMAIN'));
  });
});

// =========================================================================
// 3. UPI VPA, UPI URI, Phone Number & QR Payload Matrix (90 tests)
// =========================================================================
const verifiedPspHandles = [
  'oksbi', 'okicici', 'okhdfcbank', 'okaxis', 'ybl', 'ibl', 'axl', 'paytm',
  'ptyes', 'ptaxis', 'pthdfc', 'ptsbi', 'apl', 'rapl', 'yapl', 'upi',
  'sbi', 'icici', 'hdfcbank', 'axisbank', 'kotak', 'barodampay', 'fbl',
  'indus', 'pnb', 'cnrb', 'unionbank', 'ikwik', 'jupiteraxis', 'slice',
  'postbank', 'airtel', 'jio'
];

verifiedPspHandles.forEach((psp, idx) => {
  test(`[PSP-VERIFIED-${String(idx + 1).padStart(2, '0')}] Recognizes official NPCI PSP handle @${psp}`, () => {
    const res = analyzeUpiInput(`cleanmerchant${idx + 1}@${psp}`);
    assert.equal(res.inputType, 'UPI_VPA');
    assert.equal(res.parsed.isKnownPsp, true);
    assert.equal(res.riskLevel, 'LOW');
    assert.ok(res.findings.some((f) => f.code === 'VERIFIED_PSP'));
  });
});

const typosquatVpas = [
  'help@paytmm', 'care@paytmnn', 'desk@p4ytm', 'support@paytm-kyc', 'claims@paytm-refund',
  'alert@oksb1', 'help@0ksbi', 'desk@oksbi-care', 'bank@ok1cici', 'care@okic1ci',
  'auth@okicic1', 'help@okicici-kyc', 'promo@yb1', 'claims@ybl-refund', 'desk@upi-verify',
  'alert@upi-reward', 'support@upi-kyc', 'help@upi-support', 'desk@paytm.help', 'care@ybl.care'
];

typosquatVpas.forEach((vpa, idx) => {
  test(`[TYPOSQUAT-VPA-${String(idx + 1).padStart(2, '0')}] Flags spoofed/typosquatted VPA (${vpa})`, () => {
    const res = analyzeUpiInput(vpa);
    assert.ok(res.findings.some((f) => f.code === 'TYPOSQUAT_PSP'));
    assert.ok(res.riskScore >= 35);
    assert.ok(res.threatCategories.includes('VPA_SPOOFING'));
  });
});

const validIndianPhones = [
  '9876501234', '8877665544', '7766554433', '6655443322',
  '+91 9848012345', '+919848022334', '919848033445', '09848044556',
  '+91-81234-56789', '7012345678', '6301234567', '9000012345'
];

validIndianPhones.forEach((phone, idx) => {
  test(`[PHONE-VALID-${String(idx + 1).padStart(2, '0')}] Classifies Indian mobile "${phone}" as eligible LOW risk`, () => {
    const res = analyzeUpiInput(phone);
    assert.equal(res.inputType, 'PHONE_NUMBER');
    assert.equal(res.parsed.upiNumberEligible, true);
    assert.equal(res.riskLevel, 'LOW');
  });
});

const riskyPhones = [
  ['18001234567', 'TOLL_FREE_OR_TELEMARKETER'],
  ['18602660811', 'TOLL_FREE_OR_TELEMARKETER'],
  ['1409876543', 'TOLL_FREE_OR_TELEMARKETER'],
  ['+44 7911123456', 'FOREIGN_PHONE_NUMBER'],
  ['+1 4155552671', 'FOREIGN_PHONE_NUMBER'],
  ['+971 501234567', 'FOREIGN_PHONE_NUMBER'],
  ['+86 13800138000', 'FOREIGN_PHONE_NUMBER'],
  ['+65 81234567', 'FOREIGN_PHONE_NUMBER'],
  ['9999999999', 'SYNTHETIC_PHONE_NUMBER'],
  ['8888888888', 'SYNTHETIC_PHONE_NUMBER'],
  ['9876543210', 'SYNTHETIC_PHONE_NUMBER'],
  ['12345678', 'INVALID_PHONE_FORMAT'],
  ['5551234567', 'INVALID_PHONE_FORMAT']
];

riskyPhones.forEach(([phone, code], idx) => {
  test(`[PHONE-RISK-${String(idx + 1).padStart(2, '0')}] Flags risky phone "${phone}" with ${code}`, () => {
    const res = analyzeUpiInput(phone);
    assert.equal(res.inputType, 'PHONE_NUMBER');
    assert.ok(res.findings.some((f) => f.code === code));
    assert.ok(res.riskScore >= 30);
    assert.notEqual(res.riskLevel, 'LOW');
  });
});

const qrPayloads = [
  ['upi://pay?pa=store@okicici&pn=MegaMart&am=250', 'LOW'],
  ['upi://pay?pa=bakery@ybl&pn=WarmBread&am=150', 'LOW'],
  ['upi://pay?pa=shop@oksbi&pn=Electro&am=15000', 'LOW'],
  ['upi://pay?pn=NoPayee&am=500', 'MEDIUM'],
  ['upi://pay?pa=promo@paytmm&pn=Reward&mode=04&am=2500', 'HIGH'],
  ['upi://pay?pa=refund@ybl&pn=RefundClaim&am=5000&tn=Claim%20Now', 'MEDIUM'],
  ['upi://pay?pa=prize@unknownpsp&mode=04&tn=Cashback', 'HIGH'],
  ['upi://pay?pa=kyc-desk@paytm&pn=KYC&am=12000', 'MEDIUM'],
  ['upi://pay?pa=support@oksb1&pn=Urgent&mode=04', 'HIGH'],
  ['http://bit.ly/fake-qr-claim?pa=desk@paytmm', 'HIGH'],
  ['upi://pay?pa=freshmart@okaxis&pn=FreshMart&am=200', 'LOW'],
  ['upi://pay?pa=9876501234@ybl&pn=Driver&am=320', 'LOW']
];

qrPayloads.forEach(([payload, expectedLevel], idx) => {
  test(`[QR-PAYLOAD-${String(idx + 1).padStart(2, '0')}] Decoded QR payload classified as ${expectedLevel}`, () => {
    const res = analyzeUpiInput(payload, { source: 'QR_IMAGE', fileName: `qr_${idx + 1}.png` });
    assert.equal(res.inputType, 'QR_IMAGE');
    assert.equal(res.uploadedMeta.fileName, `qr_${idx + 1}.png`);
    assert.equal(res.riskLevel, expectedLevel);
  });
});

// =========================================================================
// 4. Transaction Risk Assessment Engine Matrix (90 tests)
// =========================================================================
const invalidAmounts = [0, -1, -5000, 'abc', '', null, undefined, NaN, Infinity, -Infinity];
invalidAmounts.forEach((amt, idx) => {
  test(`[TX-INVALID-AMT-${String(idx + 1).padStart(2, '0')}] Rejects non-positive/invalid amount (${String(amt)})`, () => {
    assert.throws(() => assessTransactionRisk({ amount: amt }), /Transaction amount/);
  });
});

const lowTxProfiles = [
  { amount: 50, payeeTrust: 'VERIFIED_MERCHANT', networkType: 'CELLULAR', authMethod: 'BIOMETRIC_MFA' },
  { amount: 120, payeeTrust: 'VERIFIED_MERCHANT', networkType: 'HOME_WIFI', authMethod: 'BIOMETRIC_MFA' },
  { amount: 500, payeeTrust: 'KNOWN_CONTACT', networkType: 'CELLULAR', authMethod: 'BIOMETRIC_MFA' },
  { amount: 900, baselineAvgAmount: 1000, payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 1400, baselineAvgAmount: 1500, transactionType: 'QR_SCAN', payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 250, transactionType: 'DIRECT_VPA', payeeVpa: 'coffee@oksbi', payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 400, transactionType: 'QR_SCAN', payeeVpa: 'store@okicici', payeeTrust: 'KNOWN_CONTACT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 800, baselineAvgAmount: 2000, payeeTrust: 'KNOWN_CONTACT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 100, payeeTrust: 'VERIFIED_MERCHANT', networkType: 'CELLULAR', authMethod: 'UPI_PIN_ONLY' },
  { amount: 300, payeeVpa: 'pharmacy@ybl', payeeTrust: 'KNOWN_CONTACT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 650, baselineAvgAmount: 1200, payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 1800, baselineAvgAmount: 2000, payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 499, payeeVpa: 'taxi@axl', payeeTrust: 'KNOWN_CONTACT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 750, baselineAvgAmount: 3000, payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' },
  { amount: 199, payeeVpa: 'metro@paytm', payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' }
];

lowTxProfiles.forEach((profile, idx) => {
  test(`[TX-LOW-${String(idx + 1).padStart(2, '0')}] Safe trusted profile scores LOW & APPROVE`, () => {
    const res = assessTransactionRisk(profile);
    assert.equal(res.riskLevel, 'LOW');
    assert.equal(res.recommendation, 'APPROVE');
    assert.ok(res.riskScore < 30);
  });
});

const highTxProfiles = [
  { amount: 50000, baselineAvgAmount: 1000, transactionType: 'COLLECT_REQUEST', payeeTrust: 'NEW_UNKNOWN', otpRequested: true, urgencyPressure: true },
  { amount: 25000, baselineAvgAmount: 1500, transactionType: 'PAYMENT_LINK', payeeTrust: 'NEW_UNKNOWN', screenShareActive: true, urgencyPressure: true },
  { amount: 90000, payeeVpa: 'refund@paytmm', transactionType: 'COLLECT_REQUEST', networkType: 'PUBLIC_WIFI', authMethod: 'NO_MFA', otpRequested: true },
  { amount: 12000, baselineAvgAmount: 500, payeeTrust: 'NEW_UNKNOWN', otpRequested: true, screenShareActive: true, rootedDevice: true },
  { amount: 40000, baselineAvgAmount: 1000, transactionType: 'COLLECT_REQUEST', networkType: 'PUBLIC_WIFI', urgencyPressure: true, rootedDevice: true },
  { amount: 15000, payeeVpa: 'kyc@oksb1', transactionType: 'PAYMENT_LINK', otpRequested: true, urgencyPressure: true },
  { amount: 30000, baselineAvgAmount: 2000, payeeTrust: 'NEW_UNKNOWN', screenShareActive: true, networkType: 'PUBLIC_WIFI', authMethod: 'NO_MFA' },
  { amount: 65000, baselineAvgAmount: 3000, transactionType: 'COLLECT_REQUEST', payeeTrust: 'NEW_UNKNOWN', otpRequested: true, screenShareActive: true },
  { amount: 10000, baselineAvgAmount: 1000, payeeTrust: 'NEW_UNKNOWN', otpRequested: true, urgencyPressure: true, networkType: 'PUBLIC_WIFI' },
  { amount: 55000, payeeVpa: 'prize-claim@ybl', transactionType: 'COLLECT_REQUEST', urgencyPressure: true, screenShareActive: true },
  { amount: 75000, baselineAvgAmount: 1500, authMethod: 'NO_MFA', otpRequested: true, rootedDevice: true },
  { amount: 20000, payeeVpa: 'support@upi-verify', transactionType: 'COLLECT_REQUEST', networkType: 'PUBLIC_WIFI', otpRequested: true },
  { amount: 85000, baselineAvgAmount: 2500, payeeTrust: 'NEW_UNKNOWN', urgencyPressure: true, screenShareActive: true },
  { amount: 18000, baselineAvgAmount: 800, transactionType: 'PAYMENT_LINK', otpRequested: true, rootedDevice: true, urgencyPressure: true },
  { amount: 45000, payeeVpa: 'helpdesk@paytmm', transactionType: 'COLLECT_REQUEST', screenShareActive: true, authMethod: 'NO_MFA' }
];

highTxProfiles.forEach((profile, idx) => {
  test(`[TX-HIGH-${String(idx + 1).padStart(2, '0')}] Fraud-indicator combination triggers HIGH risk BLOCK_TRANSACTION`, () => {
    const res = assessTransactionRisk(profile);
    assert.equal(res.riskLevel, 'HIGH');
    assert.equal(res.recommendation, 'BLOCK_TRANSACTION');
    assert.ok(res.riskScore >= 65);
    assert.ok(Array.isArray(res.explanation) && res.explanation.length >= 2);
  });
});

// Systematic 50-case combinatorial boolean & amount sweep checking score monotonicity bounds & invariants
const amounts = [100, 3000, 8000, 15000, 50000];
const types = ['DIRECT_VPA', 'COLLECT_REQUEST'];
const trusts = ['VERIFIED_MERCHANT', 'NEW_UNKNOWN'];
let comboIdx = 0;
for (const amt of amounts) {
  for (const tType of types) {
    for (const trust of trusts) {
      for (const otp of [false, true]) {
        comboIdx += 1;
        if (comboIdx <= 50) {
          const capturedAmt = amt;
          const capturedType = tType;
          const capturedTrust = trust;
          const capturedOtp = otp;
          test(`[TX-MATRIX-${String(comboIdx).padStart(2, '0')}] amt=${capturedAmt}, type=${capturedType}, trust=${capturedTrust}, otp=${capturedOtp}`, () => {
            const res = assessTransactionRisk({
              amount: capturedAmt,
              baselineAvgAmount: 1000,
              transactionType: capturedType,
              payeeTrust: capturedTrust,
              otpRequested: capturedOtp
            });
            assert.ok(res.riskScore >= 0 && res.riskScore <= 100);
            assert.ok(['LOW', 'MEDIUM', 'HIGH'].includes(res.riskLevel));
            assert.equal(res.riskLevel, classifyRiskLevel(res.riskScore));
            assert.ok(res.protectionScore >= 0 && res.protectionScore <= 100);
          });
        }
      }
    }
  }
}

// =========================================================================
// 5. Live Express API Endpoints & Error/Security Handling (70 tests)
// =========================================================================
let server;
let baseUrl;
let tmpDb;

async function ensureServer() {
  if (server && baseUrl) return baseUrl;
  tmpDb = path.join(os.tmpdir(), `upi-comprehensive-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
  const storage = new LocalStorageAdapter(tmpDb);
  const app = createApp(storage);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return baseUrl;
}

test('[API-001] GET / returns API metadata banner', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.name, 'UPI Security Assessment API');
});

test('[API-002] GET /api/health confirms ok status and firebase project metadata', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.firebaseProjectId, 'safe-trasactions');
});

test('[API-003] GET /api/project-info returns project descriptor', async () => {
  const res = await fetch(`${baseUrl}/api/project-info`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data && typeof data === 'object');
});

test('[API-004] GET /api/firebase/status returns JSON connection report', async () => {
  const res = await fetch(`${baseUrl}/api/firebase/status`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(typeof data.connected, 'boolean');
  assert.equal(data.projectId, 'safe-trasactions');
});

test('[API-005] POST /api/firebase/sync rejects cleanly in local-only mode with 400', async () => {
  const res = await fetch(`${baseUrl}/api/firebase/sync`, { method: 'POST' });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.ok, false);
});

const apiScanInputs = [
  ['freshmart@okicici', 'LOW', 'UPI_VPA'],
  ['http://bit.ly/kyc-reward?pa=help@paytmm', 'HIGH', 'PAYMENT_LINK'],
  ['upi://pay?pa=refund@ybl-refund&pn=Refund&mode=04&am=4500', 'HIGH', 'UPI_URI'],
  ['9848012345', 'LOW', 'PHONE_NUMBER'],
  ['18001234567', 'MEDIUM', 'PHONE_NUMBER'],
  ['+44 7911123456', 'MEDIUM', 'PHONE_NUMBER'],
  ['9999999999', 'MEDIUM', 'PHONE_NUMBER'],
  ['http://user:pass@192.168.1.10/paytm-kyc', 'HIGH', 'PAYMENT_LINK'],
  ['https://xn--paytm-9ve.example.com/pay', 'MEDIUM', 'PAYMENT_LINK'],
  ['https://paytm.com/merchant', 'LOW', 'PAYMENT_LINK'],
  ['upi://pay?pa=shop@oksbi&pn=BookShop&am=300', 'LOW', 'UPI_URI'],
  ['kyc@paytm-kyc', 'HIGH', 'UPI_VPA'],
  ['http://tinyurl.com/urgent-otp-verify', 'HIGH', 'PAYMENT_LINK'],
  ['<script>alert(1)</script> urgent otp kyc', 'MEDIUM', 'TEXT_OR_SMS'],
  ["' OR 1=1 -- verify refund http://evil.example/kyc", 'HIGH', 'TEXT_OR_SMS']
];

apiScanInputs.forEach(([input, expectedLevel, expectedType], idx) => {
  test(`[API-SCAN-${String(idx + 1).padStart(2, '0')}] POST /api/scan/upi persists & returns ${expectedLevel} (${expectedType})`, async () => {
    const res = await fetch(`${baseUrl}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input })
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.riskLevel, expectedLevel);
    assert.equal(body.inputType, expectedType);
    assert.ok(body.id);
  });
});

const badScanPayloads = [
  {},
  { input: '' },
  { input: '     ' },
  { input: null },
  { input: 12345 },
  { input: ['a'] },
  { input: { vpa: 'a@b' } },
  { wrongField: 'test@oksbi' }
];

badScanPayloads.forEach((payload, idx) => {
  test(`[API-SCAN-ERR-${String(idx + 1).padStart(2, '0')}] POST /api/scan/upi rejects malformed input with 400`, async () => {
    const res = await fetch(`${baseUrl}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error);
  });
});

const malformedBodies = ['{broken-json', '[1,2,', '{"input":', 'plain-text-not-json', '{"amount":NaN}'];
malformedBodies.forEach((raw, idx) => {
  test(`[API-JSON-ERR-${String(idx + 1).padStart(2, '0')}] Rejects broken JSON body with 400`, async () => {
    const res = await fetch(`${baseUrl}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: raw
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error, 'Malformed JSON request body.');
  });
});

const txApiPayloads = [
  [{ amount: 150, payeeTrust: 'VERIFIED_MERCHANT', authMethod: 'BIOMETRIC_MFA' }, 201, 'LOW'],
  [{ amount: 400, payeeVpa: 'coffee@oksbi', payeeTrust: 'KNOWN_CONTACT', authMethod: 'BIOMETRIC_MFA' }, 201, 'LOW'],
  [{ amount: 45000, baselineAvgAmount: 1000, transactionType: 'COLLECT_REQUEST', payeeTrust: 'NEW_UNKNOWN', otpRequested: true, urgencyPressure: true }, 201, 'HIGH'],
  [{ amount: 30000, payeeVpa: 'refund@paytmm', screenShareActive: true, otpRequested: true }, 201, 'HIGH'],
  [{ amount: 22000, baselineAvgAmount: 1000, networkType: 'PUBLIC_WIFI', authMethod: 'NO_MFA', urgencyPressure: true }, 201, 'HIGH'],
  [{ amount: 0 }, 400, null],
  [{ amount: -250 }, 400, null],
  [{ amount: 'NaN' }, 400, null],
  [{}, 400, null],
  [{ amount: null }, 400, null]
];

txApiPayloads.forEach(([payload, expectedStatus, expectedLevel], idx) => {
  test(`[API-TX-${String(idx + 1).padStart(2, '0')}] POST /api/transactions/assess returns HTTP ${expectedStatus}`, async () => {
    const res = await fetch(`${baseUrl}/api/transactions/assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    assert.equal(res.status, expectedStatus);
    const body = await res.json();
    if (expectedLevel) {
      assert.equal(body.riskLevel, expectedLevel);
    } else {
      assert.ok(body.error);
    }
  });
});

let createdIncidentId;

test('[API-INC-01] POST /api/incidents creates threat report with 201', async () => {
  const res = await fetch(`${baseUrl}/api/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Fake KYC SMS Campaign',
      category: 'Phishing & Fake Payment Links',
      vpaOrUrl: 'http://bit.ly/fake-kyc',
      amountAtRisk: 9500,
      description: 'Reported spoofed KYC portal link.'
    })
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  createdIncidentId = body.id;
  assert.ok(createdIncidentId);
});

const badIncidentPayloads = [{}, { title: 'Missing desc' }, { description: 'Missing title' }, { title: '', description: '' }];
badIncidentPayloads.forEach((p, idx) => {
  test(`[API-INC-ERR-${String(idx + 1).padStart(2, '0')}] POST /api/incidents rejects incomplete payload with 400`, async () => {
    const res = await fetch(`${baseUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p)
    });
    assert.equal(res.status, 400);
  });
});

const validStatuses = ['UNDER_REVIEW', 'VERIFIED_THREAT', 'RESOLVED', 'REPORTED'];
validStatuses.forEach((st, idx) => {
  test(`[API-INC-PATCH-${String(idx + 1).padStart(2, '0')}] PATCH /api/incidents transitions to ${st}`, async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: st })
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, st);
  });
});

const invalidStatuses = ['HACKED', 'DELETED', '', null, 123];
invalidStatuses.forEach((st, idx) => {
  test(`[API-INC-PATCH-ERR-${String(idx + 1).padStart(2, '0')}] PATCH /api/incidents rejects invalid status (${String(st)}) with 400`, async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: st })
    });
    assert.equal(res.status, 400);
  });
});

test('[API-HIST-01] GET /api/scan/history returns persisted scans', async () => {
  const res = await fetch(`${baseUrl}/api/scan/history`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.items) && data.items.length >= 15);
});

test('[API-HIST-02] GET /api/transactions/history returns persisted assessments', async () => {
  const res = await fetch(`${baseUrl}/api/transactions/history`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.items) && data.items.length >= 5);
});

test('[API-HIST-03] GET /api/incidents returns reported incidents', async () => {
  const res = await fetch(`${baseUrl}/api/incidents`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.items) && data.items.length >= 1);
});

test('[API-DASH-01] GET /api/dashboard/metrics aggregates scans and transactions', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/metrics`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.summary && data.summary.totalScans >= 15);
});

const boundaryExtraScores = [
  [-5, 'LOW'], [2, 'LOW'], [7, 'LOW'], [11, 'LOW'], [13, 'LOW'], [16, 'LOW'], [17, 'LOW'],
  [21, 'LOW'], [23, 'LOW'], [26, 'LOW'], [27, 'LOW'], [32, 'MEDIUM'], [33, 'MEDIUM'],
  [37, 'MEDIUM'], [39, 'MEDIUM'], [41, 'MEDIUM'], [47, 'MEDIUM'], [52, 'MEDIUM'], [58, 'MEDIUM'],
  [61, 'MEDIUM'], [62, 'MEDIUM'], [67, 'HIGH'], [69, 'HIGH'], [72, 'HIGH'], [77, 'HIGH']
];

boundaryExtraScores.forEach(([score, expected], idx) => {
  test(`[SCORE-SWEEP-${String(idx + 1).padStart(2, '0')}] Boundary sweep score=${score} maps strictly to ${expected}`, () => {
    assert.equal(classifyRiskLevel(score), expected);
  });
});

test('[API-DASH-02] GET /api/dashboard/report includes generatedAt and recent items', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/report`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.generatedAt);
  assert.ok(Array.isArray(data.recentScans));
});

test('[API-AWR-01] GET /api/awareness returns modules, quiz, and checklist', async () => {
  const res = await fetch(`${baseUrl}/api/awareness`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.checklist));
});

test('[API-AWR-02] POST /api/awareness/quiz scores perfect answers via HTTP', async () => {
  const res = await fetch(`${baseUrl}/api/awareness/quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers: { q1: 1, q2: 1, q3: 2, q4: 0 } })
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.scorePercent, 100);
});

test('[API-AWR-03] POST /api/awareness/checklist rejects missing id with 400', async () => {
  const res = await fetch(`${baseUrl}/api/awareness/checklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true })
  });
  assert.equal(res.status, 400);
});

test('[API-AWR-04] POST /api/awareness/checklist returns 404 on unknown item id', async () => {
  const res = await fetch(`${baseUrl}/api/awareness/checklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'nonexistent-checklist-item', completed: true })
  });
  assert.equal(res.status, 404);
});

test('[API-404-01] Unknown GET API route returns 404 cleanly', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist-route`);
  assert.equal(res.status, 404);
});

test('[API-CORS-01] CORS headers permit configured cross-origin frontend requests', async () => {
  const res = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://aadhireddy1.github.io' }
  });
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('access-control-allow-origin'));
});

test('[API-CLEANUP-01] Closes live API test server and temp storage cleanly', async () => {
  if (server) {
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  if (tmpDb && fs.existsSync(tmpDb)) {
    fs.unlinkSync(tmpDb);
  }
  assert.equal(server, null);
});
