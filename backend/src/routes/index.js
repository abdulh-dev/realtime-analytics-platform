const express = require('express');
const router = express.Router();
const ingestionController = require('../controllers/ingestionController');
const queryController = require('../controllers/queryController');

// Ingestion routes
router.post('/metrics/batch', ingestionController.ingestBatch);
router.post('/metrics', ingestionController.ingestSingle);

// Query routes
router.get('/metrics', queryController.getMetrics);
router.get('/metrics/latest', queryController.getLatest);
router.get('/metric-types', queryController.getMetricTypes);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;