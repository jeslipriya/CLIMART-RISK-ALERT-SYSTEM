const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('../models/User.model');
const Location = require('../models/Location.model');
const ClimateData = require('../models/ClimateData.model');
const RiskEvent = require('../models/RiskEvent.model');
const Alert = require('../models/Alert.model');

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/climate-risk-system');
    
    console.log('Connected to MongoDB. Seeding data...');

    // Clear existing data
    await User.deleteMany({});
    await Location.deleteMany({});
    await ClimateData.deleteMany({});
    await RiskEvent.deleteMany({});
    await Alert.deleteMany({});

    console.log('Cleared existing data');

    // Create test user
    const testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      gender: 'male',
      age: 30,
      profession: 'Software Developer',
      phoneNumber: '+1234567890',
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'Test State',
        country: 'Test Country',
        zipCode: '12345',
        coordinates: {
          lat: 40.7128,
          lng: -74.0060
        }
      },
      notificationPreferences: {
        email: true,
        sms: true,
        push: true,
        alertThresholds: {
          low: true,
          moderate: true,
          high: true,
          critical: true
        },
        riskTypes: {
          flood: true,
          drought: true,
          heatwave: true,
          cyclone: true,
          wildfire: true
        }
      }
    });

    console.log('Test user created:', testUser.email);

    // Create test location
    const testLocation = await Location.create({
      user: testUser._id,
      name: 'Home',
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'Test State',
        country: 'Test Country',
        zipCode: '12345',
        formatted: '123 Test St, Test City, Test Country'
      },
      coordinates: {
        lat: 40.7128,
        lng: -74.0060
      },
      isDefault: true,
      isHome: true,
      monitoring: {
        enabled: true,
        alertRadius: 10,
        riskTypes: ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire']
      }
    });

    console.log('Test location created');

    // Create sample climate data
    const now = new Date();
    for (let i = 0; i < 24; i++) {
      const timestamp = new Date(now - i * 60 * 60 * 1000);
      
      await ClimateData.create({
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128],
          name: 'Test Location'
        },
        timestamp,
        temperature: {
          current: 20 + Math.sin(i) * 5,
          min: 15 + Math.sin(i) * 3,
          max: 25 + Math.sin(i) * 3,
          feelsLike: 20 + Math.sin(i) * 4
        },
        humidity: {
          value: 60 + Math.cos(i) * 10
        },
        pressure: {
          value: 1013 + Math.sin(i) * 5
        },
        wind: {
          speed: 5 + Math.sin(i) * 3,
          direction: i * 15,
          gusts: 8 + Math.sin(i) * 4
        },
        precipitation: {
          value: i % 4 === 0 ? 2 : 0,
          probability: i % 4 === 0 ? 60 : 10
        },
        clouds: {
          cover: 30 + Math.cos(i) * 20
        },
        visibility: {
          value: 10
        },
        uvIndex: 5 + Math.sin(i) * 2,
        airQuality: {
          aqi: 50 + Math.cos(i) * 10,
          pm2_5: 12 + Math.sin(i) * 3,
          pm10: 20 + Math.sin(i) * 5
        },
        source: 'open-meteo'
      });
    }

    console.log('Sample climate data created');

    // Create sample risk events
    const riskTypes = ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire'];
    const riskLevels = ['low', 'moderate', 'high', 'critical'];

    for (let i = 0; i < 5; i++) {
      const riskType = riskTypes[Math.floor(Math.random() * riskTypes.length)];
      const riskLevel = riskLevels[Math.floor(Math.random() * riskLevels.length)];
      
      const riskEvent = await RiskEvent.create({
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128],
          name: 'Test Location',
          area: 'Test City'
        },
        riskType,
        riskLevel,
        confidence: 70 + Math.random() * 20,
        detectedAt: new Date(now - Math.random() * 7 * 24 * 60 * 60 * 1000),
        currentData: {
          temperature: 22,
          humidity: 65,
          windSpeed: 8,
          precipitation: 2
        },
        description: `Sample ${riskType} risk event`,
        recommendations: ['Monitor conditions', 'Stay informed'],
        severity: Math.floor(Math.random() * 8) + 1,
        probability: 50 + Math.random() * 40,
        status: Math.random() > 0.3 ? 'active' : 'resolved'
      });

      // Create alert for this risk
      if (riskEvent.status === 'active') {
        await Alert.create({
          user: testUser._id,
          riskEvent: riskEvent._id,
          type: riskType,
          severity: riskLevel,
          title: `Sample ${riskType} Alert`,
          message: `This is a sample ${riskLevel} ${riskType} alert`,
          location: {
            name: 'Test Location',
            coordinates: {
              lat: 40.7128,
              lng: -74.0060
            }
          },
          recommendations: ['Take precautions', 'Stay safe'],
          sentVia: [
            {
              channel: 'dashboard',
              sentAt: new Date(),
              status: 'sent'
            }
          ],
          isActive: true
        });
      }
    }

    console.log('Sample risk events and alerts created');

    console.log('✅ Database seeded successfully!');
    console.log('\nTest user credentials:');
    console.log('Email: test@example.com');
    console.log('Password: password123');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();