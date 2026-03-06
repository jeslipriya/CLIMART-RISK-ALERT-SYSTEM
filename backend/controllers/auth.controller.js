const User = require('../models/User.model');
const Location = require('../models/Location.model');
const jwt = require('jsonwebtoken');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, gender, age, profession, phoneNumber, address } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return next(new ApiError('User already exists', 400));
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      gender,
      age,
      profession,
      phoneNumber,
      address
    });

    // Create default location from address if provided
    if (address && address.coordinates && address.coordinates.lat && address.coordinates.lng) {
      await Location.create({
        user: user._id,
        name: 'Home',
        address: {
          street: address.street,
          city: address.city,
          state: address.state,
          country: address.country,
          zipCode: address.zipCode,
          formatted: `${address.street}, ${address.city}, ${address.country}`
        },
        coordinates: address.coordinates,
        isDefault: true,
        isHome: true
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output
    user.password = undefined;

    res.status(201).json(
      new ApiResponse(201, {
        user,
        token
      }, 'User registered successfully')
    );
  } catch (error) {
    logger.error('Registration error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new ApiError('Invalid credentials', 401));
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return next(new ApiError('Invalid credentials', 401));
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save({ validateBeforeSave: false });

    // Get user's default location
    const defaultLocation = await Location.findOne({ 
      user: user._id, 
      isDefault: true 
    });

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output
    user.password = undefined;

    res.status(200).json(
      new ApiResponse(200, {
        user,
        token,
        defaultLocation
      }, 'Login successful')
    );
  } catch (error) {
    logger.error('Login error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password');

    res.status(200).json(
      new ApiResponse(200, user, 'User data retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Update user profile
// @route   PUT /api/v1/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, gender, age, profession, phoneNumber, address } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        name,
        gender,
        age,
        profession,
        phoneNumber,
        address
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json(
      new ApiResponse(200, user, 'Profile updated successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Update notification preferences
// @route   PUT /api/v1/auth/notification-preferences
// @access  Private
const updateNotificationPreferences = async (req, res, next) => {
  try {
    const { email, sms, push, alertThresholds, riskTypes } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        notificationPreferences: {
          email,
          sms,
          push,
          alertThresholds,
          riskTypes
        }
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json(
      new ApiResponse(200, user.notificationPreferences, 'Notification preferences updated successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Change password
// @route   PUT /api/v1/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new ApiError('Current password is incorrect', 401));
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json(
      new ApiResponse(200, null, 'Password changed successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  updateNotificationPreferences,
  changePassword
};