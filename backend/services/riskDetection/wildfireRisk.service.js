const { THRESHOLDS, RISK_LEVELS } = require('../../config/constants');
const logger = require('../../utils/logger');

class WildfireRiskService {
  constructor() {
    this.name = 'wildfire';
  }

  async detectRisk(location, climateData) {
    try {
      const temperature = climateData.temperature?.current || 0;
      const humidity = climateData.humidity?.value || 0;
      const windSpeed = climateData.wind?.speed || 0;
      const precipitation = climateData.precipitation?.value || 0;

      // Fire risk factors
      const highTemp = temperature >= THRESHOLDS.FIRE.HIGH_TEMP_LOW_HUMIDITY.TEMP;
      const lowHumidity = humidity <= THRESHOLDS.FIRE.HIGH_TEMP_LOW_HUMIDITY.HUMIDITY;
      const highWind = windSpeed >= 30; // km/h
      const noRain = precipitation === 0;

      // Calculate Fire Weather Index (simplified)
      let fireRiskScore = 0;
      if (highTemp) fireRiskScore += 3;
      if (lowHumidity) fireRiskScore += 4;
      if (highWind) fireRiskScore += 2;
      if (noRain) fireRiskScore += 1;

      let riskLevel = RISK_LEVELS.LOW;
      let confidence = 0;
      let detected = false;

      if (fireRiskScore >= 8) {
        riskLevel = RISK_LEVELS.CRITICAL;
        confidence = 90;
        detected = true;
      } else if (fireRiskScore >= 6) {
        riskLevel = RISK_LEVELS.HIGH;
        confidence = 75;
        detected = true;
      } else if (fireRiskScore >= 4) {
        riskLevel = RISK_LEVELS.MODERATE;
        confidence = 50;
        detected = true;
      } else if (fireRiskScore >= 2) {
        riskLevel = RISK_LEVELS.LOW;
        confidence = 30;
        detected = true;
      }

      if (!detected) {
        return { detected: false };
      }

      return {
        detected: true,
        level: riskLevel,
        confidence,
        severity: this.calculateSeverity(fireRiskScore),
        probability: this.calculateProbability(fireRiskScore),
        description: this.getDescription(riskLevel, temperature, humidity, windSpeed),
        recommendations: this.getRecommendations(riskLevel),
        thresholds: {
          currentTemperature: temperature,
          currentHumidity: humidity,
          currentWindSpeed: windSpeed,
          precipitation: precipitation,
          fireRiskScore
        }
      };
    } catch (error) {
      logger.error('Wildfire risk detection error:', error);
      return { detected: false, error: error.message };
    }
  }

  calculateSeverity(score) {
    return Math.min(Math.ceil(score * 1.25), 10);
  }

  calculateProbability(score) {
    return Math.min(score * 12.5, 100);
  }

  getDescription(level, temperature, humidity, windSpeed) {
    const descriptions = {
      low: `Low wildfire risk. Temperature: ${temperature}°C, Humidity: ${humidity}%. Monitor conditions.`,
      moderate: `Moderate wildfire risk. Dry conditions with temperature ${temperature}°C and humidity ${humidity}%.`,
      high: `High wildfire risk. Very dry conditions with temperature ${temperature}°C, humidity ${humidity}%, wind ${windSpeed}km/h.`,
      critical: `CRITICAL wildfire risk! Extreme fire danger. Temperature ${temperature}°C, humidity ${humidity}%, strong winds.`
    };
    return descriptions[level] || 'Wildfire risk detected';
  }

  getRecommendations(level) {
    const recommendations = {
      low: [
        'Report any signs of fire immediately',
        'Follow local fire safety guidelines'
      ],
      moderate: [
        'Avoid outdoor burning',
        'Properly dispose of cigarettes',
        'Keep vehicles off dry grass',
        'Have an evacuation plan ready'
      ],
      high: [
        'No outdoor burning allowed',
        'Prepare emergency supplies',
        'Clear vegetation around property',
        'Charge emergency devices',
        'Stay informed of fire bans'
      ],
      critical: [
        'IMMEDIATE PREPARATION REQUIRED',
        'Follow evacuation orders if given',
        'Remove flammable items from yard',
        'Close all windows and doors',
        'Have multiple evacuation routes',
        'Monitor emergency alerts constantly'
      ]
    };
    return recommendations[level] || ['Stay informed about fire conditions'];
  }
}

module.exports = new WildfireRiskService();

