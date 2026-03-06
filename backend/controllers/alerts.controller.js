const Alert = require('../models/Alert.model');
const User = require('../models/User.model');
const { ApiResponse } = require('../utils/apiResponse');
const { ApiError } = require('../utils/apiError');
const logger = require('../utils/logger');
const notificationService = require('../services/alerting/notification.service');

// @desc    Get user's alerts
// @route   GET /api/v1/alerts
// @access  Private
const getAlerts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, severity, type, isActive } = req.query;

    const query = { user: userId };
    
    if (severity) query.severity = severity;
    if (type) query.type = type;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const alerts = await Alert.find(query)
      .populate('riskEvent', 'riskType riskLevel description')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Alert.countDocuments(query);

    res.status(200).json(
      new ApiResponse(200, {
        alerts,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      }, 'Alerts retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get alert by ID
// @route   GET /api/v1/alerts/:id
// @access  Private
const getAlertById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const alert = await Alert.findOne({
      _id: id,
      user: userId
    }).populate('riskEvent');

    if (!alert) {
      return next(new ApiError('Alert not found', 404));
    }

    // Mark as read if not already read
    if (!alert.readAt) {
      alert.readAt = new Date();
      await alert.save();
    }

    res.status(200).json(
      new ApiResponse(200, alert, 'Alert retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Mark alert as read
// @route   PUT /api/v1/alerts/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const alert = await Alert.findOneAndUpdate(
      { _id: id, user: userId },
      { readAt: new Date() },
      { new: true }
    );

    if (!alert) {
      return next(new ApiError('Alert not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, alert, 'Alert marked as read')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Mark alert as acknowledged
// @route   PUT /api/v1/alerts/:id/acknowledge
// @access  Private
const acknowledgeAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const alert = await Alert.findOneAndUpdate(
      { _id: id, user: userId },
      { acknowledgedAt: new Date() },
      { new: true }
    );

    if (!alert) {
      return next(new ApiError('Alert not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, alert, 'Alert acknowledged')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Dismiss alert
// @route   PUT /api/v1/alerts/:id/dismiss
// @access  Private
const dismissAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const alert = await Alert.findOneAndUpdate(
      { _id: id, user: userId },
      { isActive: false },
      { new: true }
    );

    if (!alert) {
      return next(new ApiError('Alert not found', 404));
    }

    res.status(200).json(
      new ApiResponse(200, alert, 'Alert dismissed')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get unread alerts count
// @route   GET /api/v1/alerts/unread/count
// @access  Private
const getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const count = await Alert.countDocuments({
      user: userId,
      readAt: null,
      isActive: true
    });

    res.status(200).json(
      new ApiResponse(200, { count }, 'Unread count retrieved')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Update alert preferences
// @route   PUT /api/v1/alerts/preferences
// @access  Private
const updateAlertPreferences = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const preferences = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { notificationPreferences: preferences },
      { new: true, runValidators: true }
    ).select('notificationPreferences');

    res.status(200).json(
      new ApiResponse(200, user.notificationPreferences, 'Alert preferences updated')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Test alert notification
// @route   POST /api/v1/alerts/test
// @access  Private
const testNotification = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { channel } = req.body;

    const user = await User.findById(userId);
    
    if (!user) {
      return next(new ApiError('User not found', 404));
    }

    const testAlert = {
      title: 'Test Alert',
      message: 'This is a test notification from Climate Risk Alert System',
      severity: 'low',
      type: 'test'
    };

    await notificationService.sendNotification(user, testAlert, channel);

    res.status(200).json(
      new ApiResponse(200, null, `Test ${channel} notification sent`)
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Bulk update alerts
// @route   PUT /api/v1/alerts/bulk
// @access  Private
const bulkUpdateAlerts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { alertIds, action } = req.body;

    if (!alertIds || !alertIds.length) {
      return next(new ApiError('No alerts specified', 400));
    }

    let update = {};
    switch (action) {
      case 'read':
        update = { readAt: new Date() };
        break;
      case 'acknowledge':
        update = { acknowledgedAt: new Date() };
        break;
      case 'dismiss':
        update = { isActive: false };
        break;
      default:
        return next(new ApiError('Invalid action', 400));
    }

    await Alert.updateMany(
      { _id: { $in: alertIds }, user: userId },
      update
    );

    res.status(200).json(
      new ApiResponse(200, null, `Alerts ${action}ed successfully`)
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  getAlerts,
  getAlertById,
  markAsRead,
  acknowledgeAlert,
  dismissAlert,
  getUnreadCount,
  updateAlertPreferences,
  testNotification,
  bulkUpdateAlerts
};