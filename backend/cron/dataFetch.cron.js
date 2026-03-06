const cron = require('node-cron');
const ClimateData = require('../models/ClimateData.model');
const Location = require('../models/Location.model');
const openMeteoService = require('../services/dataAggregation/openMeteo.service');
const riskOrchestrator = require('../services/riskDetection/riskOrchestrator.service');
const alertGenerator = require('../services/alerting/alertGenerator.service');
const logger = require('../utils/logger');

// Fetch climate data every hour
const fetchClimateData = async () => {
  try {
    logger.info('Starting scheduled climate data fetch');
    
    // Get all active locations that need monitoring
    const locations = await Location.find({ 'monitoring.enabled': true });
    
    for (const location of locations) {
      try {
        const { lat, lng } = location.coordinates;
        
        // Fetch current weather
        const weatherData = await openMeteoService.getCurrentWeather(lat, lng);
        
        // Save to database
        await ClimateData.create({
          location: {
            type: 'Point',
            coordinates: [lng, lat],
            name: location.name
          },
          timestamp: new Date(),
          temperature: {
            current: weatherData.current.temperature_2m,
            feelsLike: weatherData.current.apparent_temperature
          },
          humidity: {
            value: weatherData.current.relative_humidity_2m
          },
          wind: {
            speed: weatherData.current.wind_speed_10m,
            direction: weatherData.current.wind_direction_10m,
            gusts: weatherData.current.wind_gusts_10m
          },
          precipitation: {
            value: weatherData.current.precipitation
          },
          pressure: {
            value: weatherData.current.pressure_msl
          },
          clouds: {
            cover: weatherData.current.cloud_cover
          },
          source: 'open-meteo'
        });
        
        // Detect risks for this location
        const climateData = {
          temperature: { current: weatherData.current.temperature_2m },
          humidity: { value: weatherData.current.relative_humidity_2m },
          wind: { speed: weatherData.current.wind_speed_10m },
          precipitation: { value: weatherData.current.precipitation }
        };
        
        const risks = await riskOrchestrator.detectAllRisks(location, climateData);
        
        // Generate alerts for detected risks
        for (const risk of risks) {
          if (risk.detected) {
            await alertGenerator.generateAlerts(risk, location.user);
          }
        }
        
        logger.info(`Data fetched for location: ${location.name}`);
      } catch (error) {
        logger.error(`Error fetching data for location ${location.name}:`, error);
      }
    }
    
    logger.info('Scheduled data fetch completed');
  } catch (error) {
    logger.error('Scheduled data fetch error:', error);
  }
};

// Run every hour
const startDataFetchCron = () => {
  cron.schedule('0 * * * *', fetchClimateData);
  logger.info('Data fetch cron job scheduled');
  
  // Run immediately on startup
  fetchClimateData();
};

module.exports = { startDataFetchCron };