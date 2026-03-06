const Location = require('../models/Location.model');
const { ApiResponse } = require('../utils/apiResponse');
const { ApiError } = require('../utils/apiError');
const logger = require('../utils/logger');
const geocodingService = require('../services/location/geocoding.service');

// @desc    Add new location
// @route   POST /api/v1/location
// @access  Private
const addLocation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name, address, coordinates, isHome, isWork, tags } = req.body;

    // Check if location already exists for user
    const existingLocation = await Location.findOne({
      user: userId,
      'coordinates.lat': coordinates.lat,
      'coordinates.lng': coordinates.lng
    });

    if (existingLocation) {
      return next(new ApiError('Location already exists', 400));
    }

    // Count user locations
    const locationCount = await Location.countDocuments({ user: userId });
    
    // If this is the first location, make it default
    const isDefault = locationCount === 0;

    const location = await Location.create({
      user: userId,
      name,
      address,
      coordinates,
      isDefault,
      isHome: isHome || false,
      isWork: isWork || false,
      tags: tags || []
    });

    res.status(201).json(
      new ApiResponse(201, location, 'Location added successfully')
    );
  } catch (error) {
    logger.error('Add location error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get all user locations
// @route   GET /api/v1/location
// @access  Private
const getLocations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const locations = await Location.find({ user: userId })
      .sort({ isDefault: -1, createdAt: -1 });

    res.status(200).json(
      new ApiResponse(200, locations, 'Locations retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get location by ID
// @route   GET /api/v1/location/:id
// @access  Private
const getLocationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const location = await Location.findOne({
      _id: id,
      user: userId
    });

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, location, 'Location retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Update location
// @route   PUT /api/v1/location/:id
// @access  Private
const updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const updates = req.body;

    const location = await Location.findOneAndUpdate(
      { _id: id, user: userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, location, 'Location updated successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Delete location
// @route   DELETE /api/v1/location/:id
// @access  Private
const deleteLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const location = await Location.findOneAndDelete({
      _id: id,
      user: userId
    });

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    // If deleted location was default, set another location as default
    if (location.isDefault) {
      const nextLocation = await Location.findOne({ user: userId });
      if (nextLocation) {
        nextLocation.isDefault = true;
        await nextLocation.save();
      }
    }

    res.status(200).json(
      new ApiResponse(200, null, 'Location deleted successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Set default location
// @route   PUT /api/v1/location/:id/set-default
// @access  Private
const setDefaultLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Remove default from all user locations
    await Location.updateMany(
      { user: userId },
      { isDefault: false }
    );

    // Set new default
    const location = await Location.findOneAndUpdate(
      { _id: id, user: userId },
      { isDefault: true },
      { new: true }
    );

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, location, 'Default location set successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Search locations (geocoding)
// @route   GET /api/v1/location/search
// @access  Private
const searchLocations = async (req, res, next) => {
  try {
    const { query } = req.query;

    if (!query) {
      return next(new ApiError('Search query is required', 400));
    }

    const results = await geocodingService.searchLocations(query);

    res.status(200).json(
      new ApiResponse(200, results, 'Location search completed')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Reverse geocoding (coordinates to address)
// @route   GET /api/v1/location/reverse-geocode
// @access  Private
const reverseGeocode = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return next(new ApiError('Latitude and longitude are required', 400));
    }

    const address = await geocodingService.reverseGeocode(lat, lng);

    res.status(200).json(
      new ApiResponse(200, address, 'Reverse geocoding completed')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  addLocation,
  getLocations,
  getLocationById,
  updateLocation,
  deleteLocation,
  setDefaultLocation,
  searchLocations,
  reverseGeocode
};