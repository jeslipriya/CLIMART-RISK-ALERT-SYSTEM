const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const {
  addLocation,
  getLocations,
  getLocationById,
  updateLocation,
  deleteLocation,
  setDefaultLocation,
  searchLocations,
  reverseGeocode
} = require('../../controllers/location.controller');

router.use(protect); // All routes require authentication

router.route('/')
  .get(getLocations)
  .post(addLocation);

router.get('/search', searchLocations);
router.get('/reverse-geocode', reverseGeocode);

router.route('/:id')
  .get(getLocationById)
  .put(updateLocation)
  .delete(deleteLocation);

router.put('/:id/set-default', setDefaultLocation);

module.exports = router;