const mongoose = require('mongoose');

const riskEventSchema = new mongoose.Schema({
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    },
    name: String,
    area: String
  },
  riskType: {
    type: String,
    enum: ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire'],
    required: true
  },
  riskLevel: {
    type: String,
    enum: ['low', 'moderate', 'high', 'critical'],
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    default: 70
  },
  detectedAt: {
    type: Date,
    default: Date.now,
    required: true
  },
  startTime: Date,
  endTime: Date,
  currentData: {
    temperature: Number,
    humidity: Number,
    windSpeed: Number,
    precipitation: Number
  },
  thresholds: {
    temperature: Number,
    humidity: Number,
    windSpeed: Number,
    precipitation: Number
  },
  affectedArea: {
    type: Number,
    min: 0
  },
  population: {
    type: Number,
    min: 0
  },
  description: String,
  recommendations: [String],
  severity: {
    type: Number,
    min: 1,
    max: 10
  },
  probability: {
    type: Number,
    min: 0,
    max: 100
  },
  historicalComparison: {
    similarEvents: Number,
    averageSeverity: Number,
    trend: { type: String, enum: ['increasing', 'decreasing', 'stable'] }
  },
  weatherPatterns: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  status: {
    type: String,
    enum: ['active', 'monitoring', 'resolved', 'false-alarm'],
    default: 'active'
  },
  resolvedAt: Date,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  alerts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alert'
  }]
}, {
  timestamps: true
});

// Create indexes - these will be created when the app starts
riskEventSchema.index({ 'location.coordinates': '2dsphere' });
riskEventSchema.index({ status: 1, detectedAt: -1 });
riskEventSchema.index({ riskType: 1, riskLevel: 1 });
riskEventSchema.index({ detectedAt: -1 });

const RiskEvent = mongoose.model('RiskEvent', riskEventSchema);

// Ensure indexes are created
RiskEvent.createIndexes().catch(err => {
  console.error('Error creating RiskEvent indexes:', err);
});

module.exports = RiskEvent;