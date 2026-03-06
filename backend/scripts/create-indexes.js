const mongoose = require('mongoose');
require('dotenv').config();

const createIndexes = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/climate-risk-system');
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;

    // Create geospatial index for RiskEvent collection
    await db.collection('riskevents').createIndex({ 'location.coordinates': '2dsphere' });
    console.log('✅ Created geospatial index on riskevents.location.coordinates');

    // Create other useful indexes
    await db.collection('riskevents').createIndex({ status: 1, detectedAt: -1 });
    console.log('✅ Created index on riskevents.status and detectedAt');

    await db.collection('climatedatas').createIndex({ 'location.coordinates': '2dsphere' });
    console.log('✅ Created geospatial index on climatedatas.location.coordinates');

    await db.collection('climatedatas').createIndex({ timestamp: -1 });
    console.log('✅ Created index on climatedatas.timestamp');

    await db.collection('alerts').createIndex({ user: 1, createdAt: -1 });
    console.log('✅ Created index on alerts.user and createdAt');

    await db.collection('locations').createIndex({ user: 1, isDefault: 1 });
    console.log('✅ Created index on locations.user and isDefault');

    console.log('\n🎉 All indexes created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error creating indexes:', error);
    process.exit(1);
  }
};

createIndexes();