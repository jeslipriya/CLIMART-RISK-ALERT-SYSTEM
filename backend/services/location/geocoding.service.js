const axios = require('axios');
const logger = require('../../utils/logger');

class GeocodingService {
  constructor() {
    this.baseUrl = 'https://nominatim.openstreetmap.org';
  }

  async searchLocations(query) {
    try {
      const response = await axios.get(`${this.baseUrl}/search`, {
        params: {
          q: query,
          format: 'json',
          addressdetails: 1,
          limit: 10
        },
        headers: {
          'User-Agent': 'ClimateRiskAlertSystem/1.0'
        }
      });

      return response.data.map(item => ({
        name: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        address: {
          street: item.address.road || '',
          city: item.address.city || item.address.town || item.address.village || '',
          state: item.address.state || '',
          country: item.address.country || '',
          zipCode: item.address.postcode || ''
        }
      }));
    } catch (error) {
      logger.error('Geocoding search error:', error);
      throw error;
    }
  }

  async reverseGeocode(lat, lng) {
    try {
      const response = await axios.get(`${this.baseUrl}/reverse`, {
        params: {
          lat,
          lon: lng,
          format: 'json',
          addressdetails: 1
        },
        headers: {
          'User-Agent': 'ClimateRiskAlertSystem/1.0'
        }
      });

      const data = response.data;
      return {
        name: data.display_name,
        lat: parseFloat(data.lat),
        lng: parseFloat(data.lon),
        address: {
          street: data.address.road || '',
          city: data.address.city || data.address.town || data.address.village || '',
          state: data.address.state || '',
          country: data.address.country || '',
          zipCode: data.address.postcode || ''
        }
      };
    } catch (error) {
      logger.error('Reverse geocoding error:', error);
      throw error;
    }
  }
}

module.exports = new GeocodingService();