const ClimateData = require('../models/ClimateData.model');
const Location = require('../models/Location.model');
const { ApiResponse } = require('../utils/apiResponse');
const { ApiError } = require('../utils/apiError');
const logger = require('../utils/logger');
const openMeteoService = require('../services/dataAggregation/openMeteo.service');

// @desc    Get current climate data for location
// @route   GET /api/v1/climate-data/current
// @access  Private
const getCurrentClimateData = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return next(new ApiError('Latitude and longitude are required', 400));
    }

    // Try to get recent cached data
    const recentData = await ClimateData.findOne({
      'location.coordinates': [parseFloat(lng), parseFloat(lat)],
      timestamp: { $gte: new Date(Date.now() - 30 * 60 * 1000) } // Last 30 minutes
    }).sort({ timestamp: -1 });

    if (recentData) {
      return res.status(200).json(
        new ApiResponse(200, recentData, 'Current climate data retrieved from cache')
      );
    }

    // Fetch fresh data from Open-Meteo
    const freshData = await openMeteoService.getCurrentWeather(lat, lng);

    // Save to database
    const climateData = await ClimateData.create({
      location: {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)]
      },
      timestamp: new Date(),
      temperature: {
        current: freshData.current.temperature_2m,
        feelsLike: freshData.current.apparent_temperature
      },
      humidity: {
        value: freshData.current.relative_humidity_2m
      },
      wind: {
        speed: freshData.current.wind_speed_10m,
        direction: freshData.current.wind_direction_10m,
        gusts: freshData.current.wind_gusts_10m
      },
      precipitation: {
        value: freshData.current.precipitation,
        probability: freshData.current.precipitation_probability
      },
      pressure: {
        value: freshData.current.pressure_msl
      },
      clouds: {
        cover: freshData.current.cloud_cover
      },
      uvIndex: freshData.current.uv_index,
      source: 'open-meteo'
    });

    res.status(200).json(
      new ApiResponse(200, climateData, 'Current climate data retrieved successfully')
    );
  } catch (error) {
    logger.error('Get current climate data error:', error);
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get climate data history
// @route   GET /api/v1/climate-data/history
// @access  Private
const getClimateHistory = async (req, res, next) => {
  try {
    const { lat, lng, startDate, endDate } = req.query;

    if (!lat || !lng) {
      return next(new ApiError('Latitude and longitude are required', 400));
    }

    const query = {
      'location.coordinates': [parseFloat(lng), parseFloat(lat)]
    };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const history = await ClimateData.find(query)
      .sort({ timestamp: -1 });

    res.status(200).json(
      new ApiResponse(200, history, 'Climate history retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get climate forecast
// @route   GET /api/v1/climate-data/forecast
// @access  Private
const getClimateForecast = async (req, res, next) => {
  try {
    const { lat, lng, days = 7 } = req.query;

    if (!lat || !lng) {
      return next(new ApiError('Latitude and longitude are required', 400));
    }

    // Check if we have recent forecast data
    const recentForecast = await ClimateData.find({
      'location.coordinates': [parseFloat(lng), parseFloat(lat)],
      timestamp: { 
        $gte: new Date(),
        $lte: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
      }
    }).sort({ timestamp: 1 });

    if (recentForecast.length >= days) {
      return res.status(200).json(
        new ApiResponse(200, recentForecast, 'Forecast retrieved from cache')
      );
    }

    // Fetch fresh forecast from Open-Meteo
    const forecast = await openMeteoService.getForecast(lat, lng, days);

    // Save forecast data
    const forecastData = [];
    for (const item of forecast) {
      const data = await ClimateData.create({
        location: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)]
        },
        timestamp: new Date(item.time),
        temperature: {
          current: item.temperature_2m,
          min: item.temperature_2m_min,
          max: item.temperature_2m_max
        },
        humidity: {
          value: item.relative_humidity_2m
        },
        precipitation: {
          value: item.precipitation,
          probability: item.precipitation_probability
        },
        wind: {
          speed: item.wind_speed_10m,
          direction: item.wind_direction_10m
        },
        source: 'open-meteo-forecast'
      });
      forecastData.push(data);
    }

    res.status(200).json(
      new ApiResponse(200, forecastData, 'Forecast retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

// @desc    Get air quality data
// @route   GET /api/v1/climate-data/air-quality
// @access  Private
const getAirQuality = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return next(new ApiError('Latitude and longitude are required', 400));
    }

    const airQuality = await openMeteoService.getAirQuality(lat, lng);

    // Update or create climate data with air quality
    await ClimateData.findOneAndUpdate(
      {
        'location.coordinates': [parseFloat(lng), parseFloat(lat)],
        timestamp: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
      },
      {
        airQuality: {
          aqi: airQuality.current.european_aqi,
          pm2_5: airQuality.current.pm2_5,
          pm10: airQuality.current.pm10,
          o3: airQuality.current.ozone,
          no2: airQuality.current.nitrogen_dioxide,
          so2: airQuality.current.sulphur_dioxide,
          co: airQuality.current.carbon_monoxide
        }
      }
    );

    res.status(200).json(
      new ApiResponse(200, airQuality, 'Air quality data retrieved successfully')
    );
  } catch (error) {
    next(new ApiError(error.message, 500));
  }
};

module.exports = {
  getCurrentClimateData,
  getClimateHistory,
  getClimateForecast,
  getAirQuality
};