const axios = require('axios');
const logger = require('../../utils/logger');

class OpenMeteoService {
  constructor() {
    this.baseUrl = 'https://api.open-meteo.com/v1';
    this.airQualityUrl = 'https://air-quality-api.open-meteo.com/v1/air-quality';
    this.geocodingUrl = 'https://geocoding-api.open-meteo.com/v1/search';
  }

  async getCurrentWeather(lat, lng) {
    try {
      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          latitude: lat,
          longitude: lng,
          current: [
            'temperature_2m',
            'relative_humidity_2m',
            'apparent_temperature',
            'precipitation',
            'rain',
            'showers',
            'snowfall',
            'weather_code',
            'cloud_cover',
            'pressure_msl',
            'surface_pressure',
            'wind_speed_10m',
            'wind_direction_10m',
            'wind_gusts_10m'
          ],
          timezone: 'auto'
        }
      });

      return response.data;
    } catch (error) {
      logger.error('Open-Meteo API error:', error);
      throw new Error('Failed to fetch weather data');
    }
  }

  async getForecast(lat, lng, days = 7) {
    try {
      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          latitude: lat,
          longitude: lng,
          hourly: [
            'temperature_2m',
            'relative_humidity_2m',
            'precipitation_probability',
            'precipitation',
            'weather_code',
            'wind_speed_10m',
            'wind_direction_10m'
          ],
          daily: [
            'weather_code',
            'temperature_2m_max',
            'temperature_2m_min',
            'precipitation_sum',
            'precipitation_hours',
            'wind_speed_10m_max'
          ],
          forecast_days: days,
          timezone: 'auto'
        }
      });

      return this.formatForecast(response.data);
    } catch (error) {
      logger.error('Forecast fetch error:', error);
      throw new Error('Failed to fetch forecast data');
    }
  }

  async getAirQuality(lat, lng) {
    try {
      const response = await axios.get(this.airQualityUrl, {
        params: {
          latitude: lat,
          longitude: lng,
          current: [
            'european_aqi',
            'pm10',
            'pm2_5',
            'carbon_monoxide',
            'nitrogen_dioxide',
            'ozone',
            'sulphur_dioxide'
          ],
          timezone: 'auto'
        }
      });

      return response.data;
    } catch (error) {
      logger.error('Air quality fetch error:', error);
      throw new Error('Failed to fetch air quality data');
    }
  }

  async searchLocation(query) {
    try {
      const response = await axios.get(this.geocodingUrl, {
        params: {
          name: query,
          count: 10,
          language: 'en',
          format: 'json'
        }
      });

      return response.data.results || [];
    } catch (error) {
      logger.error('Geocoding error:', error);
      throw new Error('Failed to search location');
    }
  }

  formatForecast(data) {
    const hourly = [];
    const daily = [];

    // Format hourly forecast
    if (data.hourly) {
      for (let i = 0; i < data.hourly.time.length; i++) {
        hourly.push({
          time: data.hourly.time[i],
          temperature_2m: data.hourly.temperature_2m[i],
          relative_humidity_2m: data.hourly.relative_humidity_2m[i],
          precipitation_probability: data.hourly.precipitation_probability[i],
          precipitation: data.hourly.precipitation[i],
          weather_code: data.hourly.weather_code[i],
          wind_speed_10m: data.hourly.wind_speed_10m[i],
          wind_direction_10m: data.hourly.wind_direction_10m[i]
        });
      }
    }

    // Format daily forecast
    if (data.daily) {
      for (let i = 0; i < data.daily.time.length; i++) {
        daily.push({
          time: data.daily.time[i],
          weather_code: data.daily.weather_code[i],
          temperature_2m_max: data.daily.temperature_2m_max[i],
          temperature_2m_min: data.daily.temperature_2m_min[i],
          precipitation_sum: data.daily.precipitation_sum[i],
          precipitation_hours: data.daily.precipitation_hours[i],
          wind_speed_10m_max: data.daily.wind_speed_10m_max[i]
        });
      }
    }

    return { hourly, daily };
  }

  getWeatherDescription(code) {
    const weatherCodes = {
      0: 'Clear sky',
      1: 'Mainly clear',
      2: 'Partly cloudy',
      3: 'Overcast',
      45: 'Fog',
      48: 'Depositing rime fog',
      51: 'Light drizzle',
      53: 'Moderate drizzle',
      55: 'Dense drizzle',
      56: 'Light freezing drizzle',
      57: 'Dense freezing drizzle',
      61: 'Slight rain',
      63: 'Moderate rain',
      65: 'Heavy rain',
      66: 'Light freezing rain',
      67: 'Heavy freezing rain',
      71: 'Slight snow fall',
      73: 'Moderate snow fall',
      75: 'Heavy snow fall',
      77: 'Snow grains',
      80: 'Slight rain showers',
      81: 'Moderate rain showers',
      82: 'Violent rain showers',
      85: 'Slight snow showers',
      86: 'Heavy snow showers',
      95: 'Thunderstorm',
      96: 'Thunderstorm with slight hail',
      99: 'Thunderstorm with heavy hail'
    };
    
    return weatherCodes[code] || 'Unknown';
  }
}

module.exports = new OpenMeteoService();