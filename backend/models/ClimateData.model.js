const mongoose = require('mongoose');

const climateDataSchema = new mongoose.Schema({
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      index: '2dsphere'
    },
    name: String,
    city: String,
    country: String
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  temperature: {
    current: Number,
    min: Number,
    max: Number,
    feelsLike: Number,
    unit: { type: String, default: 'celsius' }
  },
  humidity: {
    value: Number,
    unit: { type: String, default: '%' }
  },
  pressure: {
    value: Number,
    unit: { type: String, default: 'hPa' }
  },
  wind: {
    speed: Number,
    direction: Number,
    gusts: Number,
    unit: { type: String, default: 'm/s' }
  },
  precipitation: {
    value: Number,
    probability: Number,
    type: { type: String, enum: ['rain', 'snow', 'none'] },
    unit: { type: String, default: 'mm' }
  },
  clouds: {
    cover: Number,
    unit: { type: String, default: '%' }
  },
  visibility: {
    value: Number,
    unit: { type: String, default: 'km' }
  },
  uvIndex: Number,
  airQuality: {
    aqi: Number, // Air Quality Index
    pm2_5: Number,
    pm10: Number,
    o3: Number,
    no2: Number,
    so2: Number,
    co: Number,
    unit: { type: String, default: 'µg/m³' }
  },
  soil: {
    temperature: Number,
    moisture: Number,
    unit: { type: String, default: 'celsius' }
  },
  source: {
    type: String,
    enum: ['open-meteo', 'nasa-power', 'weather-api', 'manual'],
    required: true
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  timeseries: {
    timeField: 'timestamp',
    metaField: 'location',
    granularity: 'hours'
  }
});

// Compound index for efficient queries
climateDataSchema.index({ 'location.coordinates': '2dsphere', timestamp: -1 });
climateDataSchema.index({ timestamp: -1, 'location.city': 1 });

const ClimateData = mongoose.model('ClimateData', climateDataSchema);
module.exports = ClimateData;