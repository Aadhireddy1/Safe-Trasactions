const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { LocalStorageAdapter } = require('../src/services/storageAdapter');

async function startTestServer() {
  const tmpFile = path.join(os.tmpdir(), `upi-test-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
  const storage = new LocalStorageAdapter(tmpFile);
  const app = createApp(storage);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    cleanup: async () => {
      await new Promise((resolve) => server.close(resolve));
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  };
}

test('API end-to-end health, scan, transaction assessment, incident, and dashboard flow', async () => {
  const { baseUrl, cleanup } = await startTestServer();
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    const scanRes = await fetch(`${baseUrl}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'http://verify-kyc.tinyurl.com/upi?pa=help@paytmm' })
    });
    assert.equal(scanRes.status, 201);
    const scanBody = await scanRes.json();
    assert.ok(scanBody.riskScore >= 75);

    const txRes = await fetch(`${baseUrl}/api/transactions/assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payeeVpa: 'bakery@oksbi',
        amount: 240,
        baselineAvgAmount: 500,
        transactionType: 'QR_SCAN',
        payeeTrust: 'VERIFIED_MERCHANT',
        networkType: 'CELLULAR',
        authMethod: 'BIOMETRIC_MFA'
      })
    });
    assert.equal(txRes.status, 201);
    const txBody = await txRes.json();
    assert.equal(txBody.recommendation, 'APPROVE');

    const incRes = await fetch(`${baseUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Suspicious QR Sticker at ATM',
        category: 'QR Tampering',
        vpaOrUrl: 'atmhelp@ybl',
        amountAtRisk: 2000,
        description: 'Pasted QR sticker covering merchant standee.'
      })
    });
    assert.equal(incRes.status, 201);

    const metricsRes = await fetch(`${baseUrl}/api/dashboard/metrics`);
    assert.equal(metricsRes.status, 200);
    const metrics = await metricsRes.json();
    assert.ok(metrics.summary.totalScans >= 1);
    assert.ok(metrics.summary.totalAssessments >= 1);
    assert.ok(metrics.summary.totalIncidents >= 1);
  } finally {
    await cleanup();
  }
});
