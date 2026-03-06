const mongoose = require('mongoose');
require('dotenv').config();

const forceIndexes = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/climate-risk-system');
    console.log('✅ Connected to MongoDB');

    // Get the native MongoDB driver through Mongoose
    const db = mongoose.connection.db;

    console.log('\n🔍 Checking existing indexes...');

    // Check riskevents indexes using native driver
    const collections = await db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name));

    if (collections.find(c => c.name === 'riskevents')) {
      const riskIndexes = await db.collection('riskevents').indexes();
      console.log('\n📊 RiskEvents indexes:');
      riskIndexes.forEach(idx => {
        console.log(`  - ${idx.name}:`, idx.key);
      });

      // Check if geospatial index exists
      const hasGeoIndex = riskIndexes.some(idx => 
        idx.key && idx.key['location.coordinates'] === '2dsphere'
      );

      if (hasGeoIndex) {
        console.log('✅ Geospatial index already exists on riskevents');
      } else {
        console.log('❌ Geospatial index missing on riskevents - creating now...');
        await db.collection('riskevents').createIndex({ 'location.coordinates': '2dsphere' });
        console.log('✅ Created geospatial index');
      }
    } else {
      console.log('⚠️ riskevents collection does not exist yet');
    }

    console.log('\n🎉 Index check completed!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
};

forceIndexes();