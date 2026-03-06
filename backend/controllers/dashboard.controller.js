const ClimateData = require('../models/ClimateData.model');
const RiskEvent = require('../models/RiskEvent.model');
const Alert = require('../models/Alert.model');
const Location = require('../models/Location.model');
const { ApiResponse } = require('../utils/apiResponse');
const { ApiError } = require('../utils/apiError');
const logger = require('../utils/logger');

// @desc    Get dashboard data for user's default location
// @route   GET /api/v1/dashboard
// @access  Private
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Get user's default location
    const defaultLocation = await Location.findOne({ 
      user: userId, 
      isDefault: true 
    });

    if (!defaultLocation) {
      return next(new ApiError('No default location found. Please add a location.', 404));
    }

    const { lat, lng } = defaultLocation.coordinates;

    // Get current climate data
    const currentClimate = await ClimateData.findOne({
      'location.coordinates': { $near: [lng, lat] },
      timestamp: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) } // Last 2 hours
    }).sort({ timestamp: -1 });

    // Get active risks for this location
    const activeRisks = await RiskEvent.find({
      'location.coordinates': { $near: [lng, lat] },
      status: 'active',
      detectedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }).sort({ riskLevel: -1, detectedAt: -1 });

    // Get recent alerts for this user
    const recentAlerts = await Alert.find({
      user: userId,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    })
    .populate('riskEvent', 'riskType riskLevel')
    .sort({ createdAt: -1 })
    .limit(10);

    // Get weather forecast (next 24 hours)
    const forecast = await ClimateData.find({
      'location.coordinates': { $near: [lng, lat] },
      timestamp: { 
        $gte: new Date(),
        $lte: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }
    })
    .sort({ timestamp: 1 })
    .limit(24);

    // Calculate risk summary
    const riskSummary = {
      total: activeRisks.length,
      byLevel: {
        low: activeRisks.filter(r => r.riskLevel === 'low').length,
        moderate: activeRisks.filter(r => r.riskLevel === 'moderate').length,
        high: activeRisks.filter(r => r.riskLevel === 'high').length,
        critical: activeRisks.filter(r => r.riskLevel === 'critical').length
      },
      byType: {
        flood: activeRisks.filter(r => r.riskType === 'flood').length,
        drought: activeRisks.filter(r => r.riskType === 'drought').length,
        heatwave: activeRisks.filter(r => r.riskType === 'heatwave').length,
        cyclone: activeRisks.filter(r => r.riskType === 'cyclone').length,
        wildfire: activeRisks.filter(r => r.riskType === 'wildfire').length
      }
    };

    // Prepare dashboard data
    const dashboardData = {
      location: {
        name: defaultLocation.name,
        address: defaultLocation.address,
        coordinates: defaultLocation.coordinates
      },
      current: currentClimate ? {
        temperature: currentClimate.temperature,
        humidity: currentClimate.humidity,
        wind: currentClimate.wind,
        precipitation: currentClimate.precipitation,
        airQuality: currentClimate.airQuality,
        uvIndex: currentClimate.uvIndex,
        pressure: currentClimate.pressure,
        visibility: currentClimate.visibility,
        timestamp: currentClimate.timestamp
      } : null,
      risks: activeRisks,
      riskSummary,
      alerts: recentAlerts,
      forecast: forecast.map(f => ({
        time: f.timestamp,
        temperature: f.temperature,
        humidity: f.humidity,
        precipitation: f.precipitation,
        windSpeed: f.wind.speed
      })),
      lastUpdated: new Date()
    };

    res.status(200).json(
      new ApiResponse(200, dashboardData, 'Dashboard data retrieved successfully')
    );
  } catch (error) {
    logger.error('Dashboard data error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get dashboard data for specific location
// @route   GET /api/v1/dashboard/location/:locationId
// @access  Private
const getDashboardDataByLocation = async (req, res, next) => {
  try {
    const { locationId } = req.params;
    const userId = req.user.id;

    // Verify location belongs to user
    const location = await Location.findOne({
      _id: locationId,
      user: userId
    });

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    const { lat, lng } = location.coordinates;

    // Get current climate data
    const currentClimate = await ClimateData.findOne({
      'location.coordinates': { $near: [lng, lat] },
      timestamp: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
    }).sort({ timestamp: -1 });

    // Get active risks
    const activeRisks = await RiskEvent.find({
      'location.coordinates': { $near: [lng, lat] },
      status: 'active',
      detectedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    res.status(200).json(
      new ApiResponse(200, {
        location: {
          name: location.name,
          address: location.address,
          coordinates: location.coordinates
        },
        current: currentClimate,
        risks: activeRisks
      }, 'Location dashboard data retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get historical trends for dashboard
// @route   GET /api/v1/dashboard/trends
// @access  Private
const getHistoricalTrends = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    // Get user's default location
    const defaultLocation = await Location.findOne({ 
      user: userId, 
      isDefault: true 
    });

    if (!defaultLocation) {
      return next(new ApiError('No default location found', 404));
    }

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get historical climate data
    const historicalData = await ClimateData.find({
      'location.coordinates': { $near: [defaultLocation.coordinates.lng, defaultLocation.coordinates.lat] },
      timestamp: { $gte: startDate }
    }).sort({ timestamp: 1 });

    // Group by day for trends
    const dailyTrends = {};
    historicalData.forEach(data => {
      const date = data.timestamp.toISOString().split('T')[0];
      if (!dailyTrends[date]) {
        dailyTrends[date] = {
          date,
          temperatures: [],
          humidity: [],
          precipitation: []
        };
      }
      dailyTrends[date].temperatures.push(data.temperature.current);
      dailyTrends[date].humidity.push(data.humidity.value);
      dailyTrends[date].precipitation.push(data.precipitation.value || 0);
    });

    // Calculate daily averages
    const trends = Object.values(dailyTrends).map(day => ({
      date: day.date,
      avgTemperature: day.temperatures.reduce((a, b) => a + b, 0) / day.temperatures.length,
      maxTemperature: Math.max(...day.temperatures),
      minTemperature: Math.min(...day.temperatures),
      avgHumidity: day.humidity.reduce((a, b) => a + b, 0) / day.humidity.length,
      totalPrecipitation: day.precipitation.reduce((a, b) => a + b, 0)
    }));

    res.status(200).json(
      new ApiResponse(200, trends, 'Historical trends retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  getDashboardData,
  getDashboardDataByLocation,
  getHistoricalTrends
};