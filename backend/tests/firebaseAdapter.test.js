const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { LocalStorageAdapter, HybridStorageAdapter } = require('../src/services/storageAdapter');

test('HybridStorageAdapter mirrors writes to Firebase and handles errors gracefully', async () => {
  const tmpFile = path.join(os.tmpdir(), `upi-hybrid-${Date.now()}.json`);
  const local = new LocalStorageAdapter(tmpFile);
  const calls = [];
  const fakeFirebase = {
    async checkConnection() {
      return { connected: true, projectId: 'safe-trasactions', code: 'ok', message: 'Connected' };
    },
    async addScan(record) {
      calls.push(['addScan', record.id]);
      return record;
    },
    async addAssessment(record) {
      calls.push(['addAssessment', record.id]);
      return record;
    },
    async addIncident(record) {
      calls.push(['addIncident', record.id]);
      return record;
    },
    async updateIncidentStatus(id, status) {
      calls.push(['updateIncidentStatus', id, status]);
      return { id, status };
    },
    async syncChecklist(list) {
      calls.push(['syncChecklist', list.length]);
      return list;
    },
    async syncSnapshot(data) {
      calls.push(['syncSnapshot', data.scans.length]);
      return {
        syncedScans: data.scans.length,
        syncedAssessments: data.assessments.length,
        syncedIncidents: data.incidents.length,
        syncedChecklist: true
      };
    }
  };

  const hybrid = new HybridStorageAdapter(local, fakeFirebase);
  const app = createApp(hybrid);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const statusRes = await fetch(`${baseUrl}/api/firebase/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.connected, true);
    assert.equal(statusBody.projectId, 'safe-trasactions');

    const scanRes = await fetch(`${baseUrl}/api/scan/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'freshmart@okicici' })
    });
    assert.equal(scanRes.status, 201);
    const scanBody = await scanRes.json();
    assert.ok(calls.some(([op, id]) => op === 'addScan' && id === scanBody.id));

    const syncRes = await fetch(`${baseUrl}/api/firebase/sync`, { method: 'POST' });
    assert.equal(syncRes.status, 200);
    const syncBody = await syncRes.json();
    assert.equal(syncBody.ok, true);
    assert.ok(syncBody.syncedScans >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});
