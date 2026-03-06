const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const {
  getCurrentClimateData,
  getClimateHistory,
  getClimateForecast,
  getAirQuality
} = require('../../controllers/climateData.controller');

router.use(protect); // All routes require authentication

router.get('/current', getCurrentClimateData);
router.get('/history', getClimateHistory);
router.get('/forecast', getClimateForecast);
router.get('/air-quality', getAirQuality);

module.exports = router;