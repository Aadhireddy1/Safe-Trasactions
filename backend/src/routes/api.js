const express = require('express');
const config = require('../config/env');
const {
  analyzeUpiInput,
  assessTransactionRisk,
  buildDashboardMetrics,
  getAwarenessCatalog,
  evaluateQuiz
} = require('../services/upiSecurityEngine');

function createApiRouter(storage) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'upi-security-backend',
      dataMode: config.dataMode,
      firebaseProjectId: config.firebaseProjectId,
      androidPackageName: config.androidPackageName,
      timestamp: new Date().toISOString()
    });
  });

  router.get('/project-info', (_req, res) => {
    res.json(config.projectMeta);
  });

  router.get('/firebase/status', async (_req, res, next) => {
    try {
      if (typeof storage.getFirebaseStatus === 'function') {
        const status = await storage.getFirebaseStatus();
        return res.json(status);
      }
      return res.json({
        connected: false,
        projectId: config.firebaseProjectId,
        code: 'local-only',
        message: 'Backend is running in local-only mode.'
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/firebase/sync', async (_req, res, next) => {
    try {
      if (typeof storage.syncToFirebase !== 'function') {
        return res.status(400).json({
          ok: false,
          message: 'Firebase sync is disabled in local-only mode.'
        });
      }
      const outcome = await storage.syncToFirebase();
      return res.status(outcome.ok ? 200 : 502).json(outcome);
    } catch (err) {
      next(err);
    }
  });

  router.post('/scan/upi', async (req, res, next) => {
    try {
      const { input, uploadedMeta } = req.body || {};
      if (!input || typeof input !== 'string' || !input.trim()) {
        return res.status(400).json({ error: 'Please provide a UPI URI, VPA, phone number, payment link, or QR payload.' });
      }
      const result = analyzeUpiInput(input, uploadedMeta);
      const saved = await storage.addScan(result);
      res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  });

  router.get('/scan/history', async (_req, res, next) => {
    try {
      const scans = await storage.listScans();
      res.json({ items: scans });
    } catch (err) {
      next(err);
    }
  });

  router.post('/transactions/assess', async (req, res, next) => {
    try {
      const result = assessTransactionRisk(req.body || {});
      const saved = await storage.addAssessment(result);
      res.status(201).json(saved);
    } catch (err) {
      if (err.message.includes('Transaction amount')) {
        return res.status(400).json({ error: err.message });
      }
      next(err);
    }
  });

  router.get('/transactions/history', async (_req, res, next) => {
    try {
      const assessments = await storage.listAssessments();
      res.json({ items: assessments });
    } catch (err) {
      next(err);
    }
  });

  router.get('/dashboard/metrics', async (_req, res, next) => {
    try {
      const [scans, assessments, incidents, checklist] = await Promise.all([
        storage.listScans(),
        storage.listAssessments(),
        storage.listIncidents(),
        storage.getChecklist()
      ]);
      const metrics = buildDashboardMetrics(scans, assessments, incidents, checklist);
      res.json({
        project: config.projectMeta,
        ...metrics
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/dashboard/report', async (_req, res, next) => {
    try {
      const [scans, assessments, incidents, checklist] = await Promise.all([
        storage.listScans(),
        storage.listAssessments(),
        storage.listIncidents(),
        storage.getChecklist()
      ]);
      const metrics = buildDashboardMetrics(scans, assessments, incidents, checklist);
      res.json({
        generatedAt: new Date().toISOString(),
        project: config.projectMeta,
        metrics,
        recentScans: scans.slice(0, 15),
        recentAssessments: assessments.slice(0, 15),
        incidents
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/incidents', async (_req, res, next) => {
    try {
      const incidents = await storage.listIncidents();
      res.json({ items: incidents });
    } catch (err) {
      next(err);
    }
  });

  router.post('/incidents', async (req, res, next) => {
    try {
      const {
        title,
        category,
        vpaOrUrl,
        amountAtRisk,
        description,
        severity,
        reportedBy,
        evidenceUrl,
        evidenceName
      } = req.body || {};
      if (!title || !description) {
        return res.status(400).json({ error: 'Incident title and description are required.' });
      }
      const saved = await storage.addIncident({
        title: String(title).trim(),
        category: category || 'Phishing & Fake Payment Links',
        vpaOrUrl: vpaOrUrl ? String(vpaOrUrl).trim() : '',
        amountAtRisk: Number(amountAtRisk) || 0,
        description: String(description).trim(),
        severity: severity || 'HIGH',
        reportedBy: reportedBy || 'App User',
        evidenceUrl: evidenceUrl ? String(evidenceUrl).trim() : '',
        evidenceName: evidenceName ? String(evidenceName).trim() : ''
      });
      res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/incidents/:id', async (req, res, next) => {
    try {
      const { status } = req.body || {};
      const allowed = new Set(['REPORTED', 'UNDER_REVIEW', 'VERIFIED_THREAT', 'RESOLVED']);
      if (!allowed.has(status)) {
        return res.status(400).json({ error: 'Invalid incident status.' });
      }
      const updated = await storage.updateIncidentStatus(req.params.id, status);
      if (!updated) {
        return res.status(404).json({ error: 'Incident not found.' });
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.get('/awareness', async (_req, res, next) => {
    try {
      const checklist = await storage.getChecklist();
      res.json({
        ...getAwarenessCatalog(),
        checklist
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/awareness/quiz', (req, res) => {
    const { answers } = req.body || {};
    const result = evaluateQuiz(answers || {});
    res.json(result);
  });

  router.post('/awareness/checklist', async (req, res, next) => {
    try {
      const { id, completed } = req.body || {};
      if (!id) {
        return res.status(400).json({ error: 'Checklist item id is required.' });
      }
      const updated = await storage.updateChecklistItem(id, completed);
      if (!updated) {
        return res.status(404).json({ error: 'Checklist item not found.' });
      }
      res.json({ checklist: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createApiRouter };
