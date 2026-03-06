const THRESHOLDS = require('../utils/thresholds');

module.exports = {
  RISK_LEVELS: {
    LOW: 'low',
    MODERATE: 'moderate',
    HIGH: 'high',
    CRITICAL: 'critical'
  },
  
  RISK_TYPES: {
    FLOOD: 'flood',
    DROUGHT: 'drought',
    HEATWAVE: 'heatwave',
    CYCLONE: 'cyclone',
    WILDFIRE: 'wildfire'
  },
  
  ALERT_CHANNELS: {
    EMAIL: 'email',
    SMS: 'sms',
    PUSH: 'push',
    DASHBOARD: 'dashboard'
  },
  
  DATA_SOURCES: {
    OPEN_METEO: 'open-meteo',
    NASA_POWER: 'nasa-power',
    WEATHER_API: 'weather-api'
  },
  
  THRESHOLDS: THRESHOLDS
};