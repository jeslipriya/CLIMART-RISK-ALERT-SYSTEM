const axios = require('axios');

const getGridTemperatures = async (req, res) => {
  try {
    const { lat, lng, radius = 2, points = 10 } = req.query;
    
    const centerLat = parseFloat(lat);
    const centerLng = parseFloat(lng);
    const gridRadius = parseFloat(radius);
    const gridPoints = parseInt(points);
    
    const step = gridRadius / gridPoints;
    const results = [];
    
    // Generate grid and fetch temperatures
    for (let i = -gridRadius; i <= gridRadius; i += step) {
      for (let j = -gridRadius; j <= gridRadius; j += step) {
        const gridLat = centerLat + i;
        const gridLng = centerLng + j;
        
        try {
          // Fetch from Open-Meteo
          const response = await axios.get(
            `https://api.open-meteo.com/v1/forecast?latitude=${gridLat}&longitude=${gridLng}&current_weather=true`
          );
          
          results.push({
            lat: gridLat,
            lng: gridLng,
            temperature: response.data.current_weather.temperature,
            intensity: response.data.current_weather.temperature / 50
          });
        } catch (error) {
          console.error(`Error fetching for ${gridLat}, ${gridLng}:`, error);
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Grid heatmap error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = { getGridTemperatures };