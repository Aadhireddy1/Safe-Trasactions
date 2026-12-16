const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');
const { LocalStorageAdapter } = require('../src/services/storageAdapter');
const {
  analyzeUpiInput,
  assessTransactionRisk,
  classifyRiskLevel
} = require('../src/services/upiSecurityEngine');

const ROOT = path.resolve(__dirname, '..', '..');

test('Auth & Cloud Functions enforce request.auth and admin role checks', () => {
  const fnCode = fs.readFileSync(path.join(ROOT, 'functions', 'src', 'index.ts'), 'utf8');
  assert.ok(fnCode.includes('export const analyzeUrl'));
  assert.ok(fnCode.includes('export const analyzeTransaction'));
  assert.ok(fnCode.includes('export const getAdminStats'));
  assert.ok(fnCode.includes('if (!request.auth)'));
  assert.ok(fnCode.includes("userDoc.data()?.role !== 'admin'"));
});

test('Firestore & Storage rules enforce owner isolation and prevent client role escalation', () => {
  const fsRules = fs.readFileSync(path.join(ROOT, 'firebase', 'firestore.rules'), 'utf8');
  const stRules = fs.readFileSync(path.join(ROOT, 'firebase', 'storage.rules'), 'utf8');
  assert.ok(fsRules.includes("request.resource.data.role == 'user'"));
  assert.ok(fsRules.includes('request.resource.data.role == resource.data.role'));
  assert.ok(fsRules.includes('resource.data.uid == request.auth.uid || isAdmin()'));
  assert.ok(stRules.includes('request.resource.size < 5 * 1024 * 1024'));
  assert.ok(stRules.includes("request.resource.contentType.matches('image/.*|application/pdf')"));
});

test('Registration redirects to Sign In before entering dashboard across web & app', () => {
  const appAuth = fs.readFileSync(path.join(ROOT, 'app', 'src', 'services', 'firebaseService.ts'), 'utf8');
  const webCtx = fs.readFileSync(path.join(ROOT, 'web', 'src', 'context', 'AuthContext.jsx'), 'utf8');
  assert.ok(appAuth.includes('registrationInProgress = true'));
  assert.ok(appAuth.includes('await signOut(firebaseAuth)'));
  assert.ok(webCtx.includes('suppressAuthRef.current = true'));
  assert.ok(webCtx.includes('await signOut(auth)'));
});

test('URL Scanner detects HTTP, embedded credentials, IPv4, punycode & brand keywords', () => {
  const safe = analyzeUpiInput('https://paytm.com/merchant/checkout?order=99');
  assert.equal(safe.riskLevel, 'LOW');
  assert.ok(safe.riskScore <= 29);

  const phishing = analyzeUpiInput('http://user:pass@192.168.1.50/verify-kyc-reward?pa=help@paytmm');
  assert.equal(phishing.riskLevel, 'HIGH');
  assert.ok(phishing.riskScore >= 65);

  const puny = analyzeUpiInput('https://xn--paytm-9ve.example.com/pay');
  assert.ok(puny.findings.some((f) => f.code === 'PUNYCODE_HOMOGLYPH'));
});

test('Transaction risk engine honors 3-tier classification boundaries (0-29, 30-64, 65-100)', () => {
  assert.equal(classifyRiskLevel(0), 'LOW');
  assert.equal(classifyRiskLevel(29), 'LOW');
  assert.equal(classifyRiskLevel(30), 'MEDIUM');
  assert.equal(classifyRiskLevel(64), 'MEDIUM');
  assert.equal(classifyRiskLevel(65), 'HIGH');
  assert.equal(classifyRiskLevel(100), 'HIGH');

  const high = assessTransactionRisk({
    amount: 75000,
    payeeVpa: 'support@paytmm',
    transactionType: 'COLLECT_REQUEST',
    payeeTrust: 'NEW_UNKNOWN',
    networkType: 'PUBLIC_WIFI',
    authMethod: 'NO_MFA',
    otpRequested: true,
    urgencyPressure: true
  });
  assert.equal(high.riskLevel, 'HIGH');
  assert.equal(high.recommendation, 'BLOCK_TRANSACTION');
});

test('API error handling returns clean 400 and 404 responses on invalid requests', async () => {
  const tmpFile = path.join(os.tmpdir(), `upi-sec-test-${Date.now()}.json`);
  const storage = new LocalStorageAdapter(tmpFile);
  const app = createApp(storage);
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const r1 = await fetch(`${base}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: '   ' })
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${base}/api/transactions/assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: -100 })
    });
    assert.equal(r2.status, 400);

    const r3 = await fetch(`${base}/api/incidents/does-not-exist`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'RESOLVED' })
    });
    assert.equal(r3.status, 404);

    const r4 = await fetch(`${base}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid'
    });
    assert.equal(r4.status, 400);
  } finally {
    await new Promise((r) => server.close(r));
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});

test('Phone number & typosquatted VPA phishing detection flags high-risk social engineering', () => {
  const tollFree = analyzeUpiInput('18001234567');
  assert.ok(tollFree.findings.some((f) => f.code === 'TOLL_FREE_OR_TELEMARKETER'));
  assert.ok(tollFree.riskScore >= 30);

  const foreign = analyzeUpiInput('+44 7911123456');
  assert.ok(foreign.findings.some((f) => f.code === 'FOREIGN_PHONE_NUMBER'));

  const spoof = analyzeUpiInput('kyc-refund@paytmm');
  assert.ok(spoof.findings.some((f) => f.code === 'TYPOSQUAT_PSP'));
  assert.equal(spoof.riskLevel, 'HIGH');
});

test('Auth login, logout, and reset password flows exist across web & Android apps', () => {
  const authPage = fs.readFileSync(path.join(ROOT, 'web', 'src', 'pages', 'AuthPage.jsx'), 'utf8');
  const loginJava = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'campany', 'safetransaction', 'LoginActivity.java'),
    'utf8'
  );
  const profileJava = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'campany', 'safetransaction', 'ProfileFragment.java'),
    'utf8'
  );
  assert.ok(authPage.includes('resetPassword') && authPage.includes('login'));
  assert.ok(loginJava.includes('signInWithEmailAndPassword') && loginJava.includes('sendPasswordResetEmail'));
  assert.ok(profileJava.includes('signOut()'));
});
