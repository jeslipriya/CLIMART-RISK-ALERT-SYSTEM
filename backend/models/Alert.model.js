const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  riskEvent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RiskEvent',
    required: true
  },
  type: {
    type: String,
    enum: ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire'],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'moderate', 'high', 'critical'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  location: {
    name: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  recommendations: [String],
  sentVia: [{
    channel: {
      type: String,
      enum: ['email', 'sms', 'push', 'dashboard']
    },
    sentAt: Date,
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending'
    },
    error: String
  }],
  readAt: Date,
  acknowledgedAt: Date,
  expiresAt: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes
alertSchema.index({ user: 1, createdAt: -1 });
alertSchema.index({ type: 1, severity: 1 });
alertSchema.index({ isActive: 1, expiresAt: 1 });

const Alert = mongoose.model('Alert', alertSchema);
module.exports = Alert;