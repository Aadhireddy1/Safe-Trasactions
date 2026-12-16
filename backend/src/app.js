const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { getStorageAdapter } = require('./services/storageAdapter');
const { createApiRouter } = require('./routes/api');

function createApp(storage = getStorageAdapter()) {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'UPI Security Assessment API',
      version: '1.0.0',
      docs: '/api/health'
    });
  });

  app.use('/api', createApiRouter(storage));

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err.message);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
