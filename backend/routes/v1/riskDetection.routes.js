const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const {
  detectRisks,
  getActiveRisks,
  getRiskHistory,
  resolveRisk,
  getRiskStatistics
} = require('../../controllers/riskDetection.controller');

router.use(protect); // All routes require authentication

router.post('/detect', detectRisks);
router.get('/active', getActiveRisks);
router.get('/history', getRiskHistory);
router.get('/statistics', getRiskStatistics);
router.put('/:riskId/resolve', resolveRisk);

module.exports = router;