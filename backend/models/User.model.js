const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    default: 'prefer-not-to-say'
  },
  age: {
    type: Number,
    min: 0,
    max: 120
  },
  profession: {
    type: String,
    trim: true
  },
  phoneNumber: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: false },
    push: { type: Boolean, default: true },
    alertThresholds: {
      low: { type: Boolean, default: true },
      moderate: { type: Boolean, default: true },
      high: { type: Boolean, default: true },
      critical: { type: Boolean, default: true }
    },
    riskTypes: {
      flood: { type: Boolean, default: true },
      drought: { type: Boolean, default: true },
      heatwave: { type: Boolean, default: true },
      cyclone: { type: Boolean, default: true },
      wildfire: { type: Boolean, default: true }
    }
  },
  savedLocations: [{
    name: String,
    address: String,
    coordinates: {
      lat: Number,
      lng: Number
    },
    isDefault: { type: Boolean, default: false }
  }],
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  passwordChangedAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Get default location
userSchema.methods.getDefaultLocation = function() {
  const defaultLocation = this.savedLocations.find(loc => loc.isDefault);
  if (defaultLocation) return defaultLocation;
  
  // Return first location or address-based location
  if (this.savedLocations.length > 0) return this.savedLocations[0];
  if (this.address?.coordinates?.lat && this.address?.coordinates?.lng) {
    return {
      name: 'Home',
      address: `${this.address.street}, ${this.address.city}`,
      coordinates: this.address.coordinates
    };
  }
  return null;
};

const User = mongoose.model('User', userSchema);
module.exports = User;