const ClimateData = require('../models/ClimateData.model');
const Location = require('../models/Location.model');

const getLocationsTemperature = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get all user locations
    const locations = await Location.find({ user: userId });
    
    // Get temperature data for each location
    const locationsWithTemp = await Promise.all(
      locations.map(async (loc) => {
        const climateData = await ClimateData.findOne({
          'location.coordinates': [loc.coordinates.lng, loc.coordinates.lat],
          timestamp: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
        }).sort({ timestamp: -1 });

        return {
          _id: loc._id,
          name: loc.name,
          address: loc.address,
          coordinates: loc.coordinates,
          temperature: climateData?.temperature?.current || null,
          humidity: climateData?.humidity?.value || null,
          timestamp: climateData?.timestamp || null,
          isDefault: loc.isDefault
        };
      })
    );

    res.json({
      success: true,
      data: locationsWithTemp
    });
  } catch (error) {
    console.error('Error fetching locations temperature:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

module.exports = {
  getLocationsTemperature
};