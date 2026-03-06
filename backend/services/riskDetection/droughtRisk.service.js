const { THRESHOLDS, RISK_LEVELS } = require('../../config/constants');
const logger = require('../../utils/logger');

class DroughtRiskService {
  constructor() {
    this.thresholds = THRESHOLDS.DROUGHT;
    this.name = 'drought';
  }

  async detectRisk(location, climateData) {
    try {
      const precipitation = climateData.precipitation?.value || 0;
      const humidity = climateData.humidity?.value || 0;
      const temperature = climateData.temperature?.current || 0;

      // Check for drought conditions (simplified - would need historical data)
      const noRain = precipitation === 0;
      const lowHumidity = humidity <= THRESHOLDS.HUMIDITY.VERY_LOW;
      const highTemp = temperature >= 35;

      let riskLevel = RISK_LEVELS.LOW;
      let confidence = 0;
      let detected = false;

      if (noRain && lowHumidity && highTemp) {
        riskLevel = RISK_LEVELS.HIGH;
        confidence = 75;
        detected = true;
      } else if ((noRain && lowHumidity) || (noRain && highTemp)) {
        riskLevel = RISK_LEVELS.MODERATE;
        confidence = 50;
        detected = true;
      } else if (noRain) {
        riskLevel = RISK_LEVELS.LOW;
        confidence = 30;
        detected = true;
      }

      if (!detected) {
        return { detected: false };
      }

      const severity = this.calculateSeverity(precipitation, humidity, temperature);
      const probability = this.calculateProbability(precipitation, humidity, temperature);

      return {
        detected: true,
        level: riskLevel,
        confidence,
        severity,
        probability,
        description: this.getDescription(riskLevel, precipitation),
        recommendations: this.getRecommendations(riskLevel),
        thresholds: {
          currentPrecipitation: precipitation,
          currentHumidity: humidity,
          currentTemperature: temperature,
          lowHumidityThreshold: THRESHOLDS.HUMIDITY.VERY_LOW
        }
      };
    } catch (error) {
      logger.error('Drought risk detection error:', error);
      return { detected: false, error: error.message };
    }
  }

  calculateSeverity(precipitation, humidity, temperature) {
    let severity = 1;
    
    if (precipitation === 0) severity += 3;
    if (humidity <= THRESHOLDS.HUMIDITY.VERY_LOW) severity += 3;
    if (temperature >= 35) severity += 2;
    
    return Math.min(severity, 10);
  }

  calculateProbability(precipitation, humidity, temperature) {
    let probability = 0;
    
    if (precipitation === 0) probability += 30;
    if (humidity <= THRESHOLDS.HUMIDITY.VERY_LOW) probability += 30;
    if (temperature >= 35) probability += 20;
    
    return Math.min(probability, 100);
  }

  getDescription(level, precipitation) {
    const descriptions = {
      low: `Low drought risk. Current precipitation: ${precipitation}mm. Monitor conditions.`,
      moderate: `Moderate drought risk. Extended dry period may impact agriculture.`,
      high: `High drought risk. Severe dry conditions with potential water shortages.`
    };
    return descriptions[level] || 'Drought risk detected';
  }

  getRecommendations(level) {
    const recommendations = {
      low: [
        'Conserve water where possible',
        'Monitor local water restrictions',
        'Keep plants well-watered'
      ],
      moderate: [
        'Follow water conservation guidelines',
        'Limit outdoor watering',
        'Check for and fix leaks',
        'Use drought-resistant plants'
      ],
      high: [
        'Implement strict water conservation',
        'Avoid all non-essential water use',
        'Prepare for possible water restrictions',
        'Protect sensitive crops/plants',
        'Monitor for fire risk'
      ]
    };
    return recommendations[level] || ['Conserve water'];
  }
}

module.exports = new DroughtRiskService();