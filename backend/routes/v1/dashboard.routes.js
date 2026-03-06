const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const {
  getDashboardData,
  getDashboardDataByLocation,
  getHistoricalTrends
} = require('../../controllers/dashboard.controller');

router.get('/', protect, getDashboardData);
router.get('/location/:locationId', protect, getDashboardDataByLocation);
router.get('/trends', protect, getHistoricalTrends);

module.exports = router;