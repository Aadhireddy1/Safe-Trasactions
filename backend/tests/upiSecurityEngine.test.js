const test = require('node:test');
const assert = require('node:assert/strict');
const {
  analyzeUpiInput,
  assessTransactionRisk,
  classifyRiskLevel,
  evaluateQuiz
} = require('../src/services/upiSecurityEngine');

test('classifyRiskLevel follows 3-tier workflow thresholds (0-29, 30-64, 65-100)', () => {
  assert.equal(classifyRiskLevel(0), 'LOW');
  assert.equal(classifyRiskLevel(29), 'LOW');
  assert.equal(classifyRiskLevel(30), 'MEDIUM');
  assert.equal(classifyRiskLevel(64), 'MEDIUM');
  assert.equal(classifyRiskLevel(65), 'HIGH');
  assert.equal(classifyRiskLevel(100), 'HIGH');
});

test('analyzeUpiInput marks legitimate merchant UPI URI as LOW risk', () => {
  const result = analyzeUpiInput('upi://pay?pa=freshmart@okicici&pn=FreshMart&am=450&tn=Groceries');
  assert.equal(result.inputType, 'UPI_URI');
  assert.equal(result.riskLevel, 'LOW');
  assert.equal(result.safeToProceed, true);
  assert.equal(result.parsed.vpa, 'freshmart@okicici');
});

test('analyzeUpiInput flags phishing HTTP shortened link with typosquat VPA as HIGH', () => {
  const result = analyzeUpiInput('http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm&am=4999');
  assert.equal(result.inputType, 'PAYMENT_LINK');
  assert.equal(result.riskLevel, 'HIGH');
  assert.equal(result.safeToProceed, false);
  assert.ok(result.threatCategories.includes('PHISHING_LINK'));
  assert.ok(result.threatCategories.includes('VPA_SPOOFING'));
});

test('analyzeUpiInput flags collect/refund lure URI as HIGH risk', () => {
  const result = analyzeUpiInput('upi://pay?pa=refund.claim@ybl&pn=Cashback&am=2000&mode=04&tn=Urgent%20Refund');
  assert.ok(result.riskScore >= 65);
  assert.equal(result.riskLevel, 'HIGH');
  assert.ok(result.threatCategories.includes('COLLECT_TRAP'));
});

test('assessTransactionRisk blocks transaction when OTP fraud and screen share are active', () => {
  const result = assessTransactionRisk({
    payeeVpa: 'support@paytmm',
    amount: 25000,
    baselineAvgAmount: 1000,
    transactionType: 'COLLECT_REQUEST',
    payeeTrust: 'NEW_UNKNOWN',
    networkType: 'PUBLIC_WIFI',
    authMethod: 'UPI_PIN_ONLY',
    otpRequested: true,
    urgencyPressure: true,
    screenShareActive: true
  });
  assert.equal(result.riskLevel, 'HIGH');
  assert.equal(result.recommendation, 'BLOCK_TRANSACTION');
  assert.ok(result.flags.includes('OTP_FRAUD_INDICATOR'));
  assert.ok(result.flags.includes('SCREEN_SHARE_ACTIVE'));
});

test('assessTransactionRisk approves trusted low-amount biometric MFA transaction', () => {
  const result = assessTransactionRisk({
    payeeVpa: 'canteen@oksbi',
    amount: 150,
    baselineAvgAmount: 500,
    transactionType: 'QR_SCAN',
    payeeTrust: 'VERIFIED_MERCHANT',
    networkType: 'CELLULAR',
    authMethod: 'BIOMETRIC_MFA'
  });
  assert.equal(result.riskLevel, 'LOW');
  assert.equal(result.recommendation, 'APPROVE');
  assert.ok(result.protectionScore >= 90);
});

test('evaluateQuiz scores answers accurately', () => {
  const res = evaluateQuiz({ q1: 1, q2: 1, q3: 2, q4: 0 });
  assert.equal(res.correctCount, 4);
  assert.equal(res.scorePercent, 100);
});

test('analyzeUpiInput detects embedded URL credentials, deep subdomains, and brand-keyword domains', () => {
  const result = analyzeUpiInput('https://user:pass@secure.login.verify.paytm-alert.example.com/checkout?token=' + 'a'.repeat(140));
  assert.ok(result.riskScore >= 60);
  const codes = result.findings.map((f) => f.code);
  assert.ok(codes.includes('EMBEDDED_URL_CREDENTIALS'));
  assert.ok(codes.includes('DEEP_SUBDOMAIN'));
  assert.ok(codes.includes('PAYMENT_BRAND_IN_DOMAIN'));
  assert.ok(codes.includes('LONG_OBFUSCATED_URL'));
});

test('analyzeUpiInput analyzes Indian phone numbers, foreign numbers, and QR uploaded metadata', () => {
  const validMobile = analyzeUpiInput('+91 9840123456');
  assert.equal(validMobile.inputType, 'PHONE_NUMBER');
  assert.equal(validMobile.riskLevel, 'LOW');
  assert.equal(validMobile.parsed.upiNumberEligible, true);

  const syntheticMobile = analyzeUpiInput('+91 9876543210');
  assert.equal(syntheticMobile.inputType, 'PHONE_NUMBER');
  assert.equal(syntheticMobile.parsed.numberType, 'SYNTHETIC_PATTERN');

  const foreignNum = analyzeUpiInput('+1 5551234567');
  assert.equal(foreignNum.inputType, 'PHONE_NUMBER');
  assert.ok(foreignNum.riskScore >= 40);

  const qrScan = analyzeUpiInput('upi://pay?pa=shop@okicici&pn=Shop&am=199', {
    source: 'QR_IMAGE',
    fileName: 'shop-qr.png',
    fileSize: 24500
  });
  assert.equal(qrScan.inputType, 'QR_IMAGE');
  assert.equal(qrScan.parsed.decodedType, 'UPI_URI');
  assert.equal(qrScan.parsed.pspProvider, 'ICICI Bank (Google Pay)');
  assert.equal(qrScan.uploadedMeta.fileName, 'shop-qr.png');
});
