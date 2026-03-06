const THRESHOLDS = {
  TEMPERATURE: {
    HEATWAVE_DAY: 35, // Celsius
    HEATWAVE_NIGHT: 25,
    EXTREME_HEAT: 40
  },
  RAINFALL: {
    HEAVY_RAIN: 50, // mm per hour
    EXTREME_RAIN: 100,
    FLOOD_RISK_24H: 200 // mm in 24 hours
  },
  WIND: {
    STORM_WARNING: 60, // km/h
    CYCLONE_WARNING: 90,
    EXTREME_WIND: 120
  },
  HUMIDITY: {
    VERY_LOW: 20, // %
    VERY_HIGH: 85
  },
  DROUGHT: {
    NO_RAIN_DAYS: 30,
    SEVERE_DROUGHT_DAYS: 60
  },
  FIRE: {
    HIGH_TEMP_LOW_HUMIDITY: {
      TEMP: 30,
      HUMIDITY: 30
    }
  }
};

module.exports = THRESHOLDS;