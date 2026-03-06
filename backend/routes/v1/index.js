const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const climateDataRoutes = require('./climateData.routes');
const alertsRoutes = require('./alerts.routes');
const riskDetectionRoutes = require('./riskDetection.routes');
const locationRoutes = require('./location.routes');
const dashboardRoutes = require('./dashboard.routes');

router.use('/auth', authRoutes);
router.use('/climate-data', climateDataRoutes);
router.use('/alerts', alertsRoutes);
router.use('/risk-detection', riskDetectionRoutes);
router.use('/location', locationRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;