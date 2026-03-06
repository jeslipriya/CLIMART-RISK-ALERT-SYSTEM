const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    street: String,
    city: {
      type: String,
      required: true
    },
    state: String,
    country: {
      type: String,
      required: true
    },
    zipCode: String,
    formatted: String
  },
  coordinates: {
    lat: {
      type: Number,
      required: true
    },
    lng: {
      type: Number,
      required: true
    }
  },
  placeId: String,
  types: [String], // Google Maps place types
  isDefault: {
    type: Boolean,
    default: false
  },
  isHome: {
    type: Boolean,
    default: false
  },
  isWork: {
    type: Boolean,
    default: false
  },
  tags: [String],
  notes: String,
  weatherHistory: [{
    date: Date,
    temperature: Number,
    humidity: Number,
    conditions: String
  }],
  riskHistory: [{
    date: Date,
    riskType: String,
    riskLevel: String
  }],
  monitoring: {
    enabled: { type: Boolean, default: true },
    alertRadius: { type: Number, default: 10 }, // km
    riskTypes: [{
      type: String,
      enum: ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire']
    }],
    thresholds: {
      temperature: Number,
      windSpeed: Number,
      precipitation: Number
    }
  },
  metadata: {
    timezone: String,
    elevation: Number,
    population: Number,
    landCover: String
  }
}, {
  timestamps: true
});

// Ensure only one default location per user
locationSchema.pre('save', async function(next) {
  if (this.isDefault) {
    await this.constructor.updateMany(
      { user: this.user, _id: { $ne: this._id } },
      { isDefault: false }
    );
  }
  next();
});

// Geospatial index
locationSchema.index({ coordinates: '2dsphere' });
locationSchema.index({ user: 1, isDefault: 1 });
locationSchema.index({ 'address.city': 1, 'address.country': 1 });

const Location = mongoose.model('Location', locationSchema);
module.exports = Location;