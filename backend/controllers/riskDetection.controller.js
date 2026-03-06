const RiskEvent = require('../models/RiskEvent.model');
const ClimateData = require('../models/ClimateData.model');
const Location = require('../models/Location.model');
const { ApiResponse } = require('../utils/apiResponse');
const { ApiError } = require('../utils/apiError');
const logger = require('../utils/logger');
const riskOrchestrator = require('../services/riskDetection/riskOrchestrator.service');
const alertGenerator = require('../services/alerting/alertGenerator.service');

// @desc    Detect risks for a location
// @route   POST /api/v1/risk-detection/detect
// @access  Private
const detectRisks = async (req, res, next) => {
  try {
    const { locationId } = req.body;
    const userId = req.user.id;

    // Get location
    const location = await Location.findOne({
      _id: locationId,
      user: userId
    });

    if (!location) {
      return next(new ApiError('Location not found', 404));
    }

    // Get recent climate data
    const climateData = await ClimateData.findOne({
      'location.coordinates': [location.coordinates.lng, location.coordinates.lat],
      timestamp: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
    }).sort({ timestamp: -1 });

    if (!climateData) {
      return next(new ApiError('No recent climate data available', 404));
    }

    // Detect risks using orchestrator
    const detectedRisks = await riskOrchestrator.detectAllRisks(
      location,
      climateData
    );

    // Save detected risks to database
    const savedRisks = [];
    for (const risk of detectedRisks) {
      if (risk.detected) {
        // Check if similar risk already exists
        const existingRisk = await RiskEvent.findOne({
          location: {
            type: 'Point',
            coordinates: [location.coordinates.lng, location.coordinates.lat]
          },
          riskType: risk.type,
          status: 'active',
          detectedAt: { $gte: new Date(Date.now() - 6 * 60 * 60 * 1000) }
        });

        if (!existingRisk) {
          const riskEvent = await RiskEvent.create({
            location: {
              type: 'Point',
              coordinates: [location.coordinates.lng, location.coordinates.lat],
              name: location.name,
              area: location.address.city
            },
            riskType: risk.type,
            riskLevel: risk.level,
            confidence: risk.confidence,
            currentData: {
              temperature: climateData.temperature?.current,
              humidity: climateData.humidity?.value,
              windSpeed: climateData.wind?.speed,
              precipitation: climateData.precipitation?.value
            },
            thresholds: risk.thresholds,
            description: risk.description,
            recommendations: risk.recommendations,
            severity: risk.severity,
            probability: risk.probability,
            status: 'active'
          });

          savedRisks.push(riskEvent);

          // Generate alerts for this risk
          await alertGenerator.generateAlerts(riskEvent, userId);
        } else {
          savedRisks.push(existingRisk);
        }
      }
    }

    res.status(200).json(
      new ApiResponse(200, {
        detected: savedRisks.length,
        risks: savedRisks
      }, 'Risk detection completed')
    );
  } catch (error) {
    logger.error('Risk detection error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get active risks for user
// @route   GET /api/v1/risk-detection/active
// @access  Private
const getActiveRisks = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get user's locations
    const locations = await Location.find({ user: userId });
    
    if (!locations.length) {
      return res.status(200).json(
        new ApiResponse(200, [], 'No locations found')
      );
    }

    // Build query for risks near user's locations
    const locationQueries = locations.map(loc => ({
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [loc.coordinates.lng, loc.coordinates.lat]
          },
          $maxDistance: 50000 // 50km radius
        }
      }
    }));

    const activeRisks = await RiskEvent.find({
      $or: locationQueries,
      status: 'active',
      detectedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    }).sort({ riskLevel: -1, detectedAt: -1 });

    res.status(200).json(
      new ApiResponse(200, activeRisks, 'Active risks retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get risk history
// @route   GET /api/v1/risk-detection/history
// @access  Private
const getRiskHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { days = 30, type } = req.query;

    // Get user's locations
    const locations = await Location.find({ user: userId });
    
    if (!locations.length) {
      return res.status(200).json(
        new ApiResponse(200, [], 'No locations found')
      );
    }

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Build query
    const query = {
      'location.coordinates': {
        $in: locations.map(loc => [loc.coordinates.lng, loc.coordinates.lat])
      },
      detectedAt: { $gte: startDate }
    };

    if (type) {
      query.riskType = type;
    }

    const riskHistory = await RiskEvent.find(query)
      .sort({ detectedAt: -1 });

    res.status(200).json(
      new ApiResponse(200, riskHistory, 'Risk history retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Resolve a risk
// @route   PUT /api/v1/risk-detection/:riskId/resolve
// @access  Private
const resolveRisk = async (req, res, next) => {
  try {
    const { riskId } = req.params;
    const userId = req.user.id;

    const risk = await RiskEvent.findById(riskId);
    
    if (!risk) {
      return next(new ApiError('Risk not found', 404));
    }

    risk.status = 'resolved';
    risk.resolvedAt = new Date();
    risk.resolvedBy = userId;
    await risk.save();

    // Update related alerts
    await Alert.updateMany(
      { riskEvent: riskId, isActive: true },
      { isActive: false }
    );

    res.status(200).json(
      new ApiResponse(200, risk, 'Risk resolved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get risk statistics
// @route   GET /api/v1/risk-detection/statistics
// @access  Private
const getRiskStatistics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    const locations = await Location.find({ user: userId });
    
    if (!locations.length) {
      return res.status(200).json(
        new ApiResponse(200, {
          total: 0,
          byType: {},
          byLevel: {},
          trend: []
        }, 'No statistics available')
      );
    }

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const locationCoords = locations.map(loc => [loc.coordinates.lng, loc.coordinates.lat]);

    const statistics = await RiskEvent.aggregate([
      {
        $match: {
          'location.coordinates': { $in: locationCoords },
          detectedAt: { $gte: startDate }
        }
      },
      {
        $facet: {
          byType: [
            { $group: { _id: '$riskType', count: { $sum: 1 } } }
          ],
          byLevel: [
            { $group: { _id: '$riskLevel', count: { $sum: 1 } } }
          ],
          timeline: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$detectedAt' } },
                count: { $sum: 1 }
              }
            },
            { $sort: { _id: 1 } }
          ],
          total: [
            { $count: 'count' }
          ]
        }
      }
    ]);

    const result = {
      total: statistics[0]?.total[0]?.count || 0,
      byType: Object.fromEntries(
        statistics[0]?.byType.map(item => [item._id, item.count]) || []
      ),
      byLevel: Object.fromEntries(
        statistics[0]?.byLevel.map(item => [item._id, item.count]) || []
      ),
      timeline: statistics[0]?.timeline || []
    };

    res.status(200).json(
      new ApiResponse(200, result, 'Risk statistics retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  detectRisks,
  getActiveRisks,
  getRiskHistory,
  resolveRisk,
  getRiskStatistics
};