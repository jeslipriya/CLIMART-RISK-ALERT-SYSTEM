const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const { getLocationsTemperature } = require('../../controllers/map.controller');
const { getGridTemperatures } = require('../../controllers/gridHeatmap.controller');


router.get('/grid-temperatures', protect, getGridTemperatures);
router.get('/temperatures', protect, getLocationsTemperature);

module.exports = router;