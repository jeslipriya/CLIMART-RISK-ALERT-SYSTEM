const { THRESHOLDS, RISK_LEVELS } = require('../../config/constants');
const logger = require('../../utils/logger');

class HeatwaveRiskService {
  constructor() {
    this.thresholds = THRESHOLDS.TEMPERATURE;
    this.name = 'heatwave';
  }

  async detectRisk(location, climateData) {
    try {
      const temperature = climateData.temperature?.current || 0;
      const humidity = climateData.humidity?.value || 0;
      
      // Calculate heat index (apparent temperature)
      const heatIndex = this.calculateHeatIndex(temperature, humidity);
      
      // Check for heatwave conditions
      const isHeatwave = temperature >= this.thresholds.HEATWAVE_DAY;
      const isExtremeHeat = temperature >= this.thresholds.EXTREME_HEAT;
      const highHeatIndex = heatIndex >= 40; // Dangerous heat index

      let riskLevel = RISK_LEVELS.LOW;
      let confidence = 0;
      let detected = false;

      if (isExtremeHeat || (isHeatwave && highHeatIndex)) {
        riskLevel = RISK_LEVELS.CRITICAL;
        confidence = 95;
        detected = true;
      } else if (isHeatwave && temperature >= 38) {
        riskLevel = RISK_LEVELS.HIGH;
        confidence = 80;
        detected = true;
      } else if (isHeatwave) {
        riskLevel = RISK_LEVELS.MODERATE;
        confidence = 65;
        detected = true;
      } else if (temperature >= 32 && humidity > 70) {
        riskLevel = RISK_LEVELS.LOW;
        confidence = 40;
        detected = true;
      }

      if (!detected) {
        return { detected: false };
      }

      const severity = this.calculateSeverity(temperature, heatIndex);
      const probability = this.calculateProbability(temperature, heatIndex);

      return {
        detected: true,
        level: riskLevel,
        confidence,
        severity,
        probability,
        description: this.getDescription(riskLevel, temperature, heatIndex),
        recommendations: this.getRecommendations(riskLevel, temperature),
        thresholds: {
          currentTemperature: temperature,
          heatIndex: heatIndex,
          heatwaveThreshold: this.thresholds.HEATWAVE_DAY,
          extremeHeatThreshold: this.thresholds.EXTREME_HEAT
        }
      };
    } catch (error) {
      logger.error('Heatwave risk detection error:', error);
      return { detected: false, error: error.message };
    }
  }

  calculateHeatIndex(temp, humidity) {
    // Simplified heat index calculation
    // More accurate formula would use the full Rothfusz regression
    if (temp < 27) return temp;
    
    const hi = -8.784695 +
      1.61139411 * temp +
      2.338549 * humidity -
      0.14611605 * temp * humidity -
      0.012308094 * temp * temp -
      0.016424828 * humidity * humidity +
      0.002211732 * temp * temp * humidity +
      0.00072546 * temp * humidity * humidity -
      0.000003582 * temp * temp * humidity * humidity;
    
    return Math.round(hi * 10) / 10;
  }

  calculateSeverity(temperature, heatIndex) {
    if (temperature >= this.thresholds.EXTREME_HEAT || heatIndex >= 50) return 10;
    if (temperature >= 40 || heatIndex >= 45) return 8;
    if (temperature >= 38 || heatIndex >= 40) return 6;
    if (temperature >= 35 || heatIndex >= 35) return 4;
    return 2;
  }

  calculateProbability(temperature, heatIndex) {
    if (temperature >= this.thresholds.EXTREME_HEAT || heatIndex >= 45) return 95;
    if (temperature >= 40 || heatIndex >= 40) return 80;
    if (temperature >= 38 || heatIndex >= 35) return 60;
    return 30;
  }

  getDescription(level, temperature, heatIndex) {
    const descriptions = {
      low: `Mild heat conditions with temperature ${temperature}°C (feels like ${heatIndex}°C). Stay hydrated.`,
      moderate: `Moderate heatwave risk with temperature ${temperature}°C (feels like ${heatIndex}°C). Limit outdoor activities.`,
      high: `High heatwave risk with temperature ${temperature}°C (feels like ${heatIndex}°C). Take precautions against heat stress.`,
      critical: `CRITICAL heatwave conditions! Temperature ${temperature}°C (feels like ${heatIndex}°C). Immediate action required to prevent heat-related illnesses.`
    };
    return descriptions[level] || 'Heatwave risk detected';
  }

  getRecommendations(level, temperature) {
    const recommendations = {
      low: [
        'Stay hydrated',
        'Wear light clothing',
        'Use sunscreen if going outside'
      ],
      moderate: [
        'Avoid strenuous outdoor activities',
        'Stay in shaded or air-conditioned areas',
        'Check on elderly and vulnerable neighbors',
        'Never leave children or pets in vehicles'
      ],
      high: [
        'Limit outdoor activities to early morning or evening',
        'Drink plenty of water even if not thirsty',
        'Take cool showers or baths',
        'Watch for signs of heat exhaustion',
        'Keep blinds or curtains closed during peak heat'
      ],
      critical: [
        'STAY INDOORS in air-conditioned areas',
        'Avoid any outdoor activities',
        'Check on vulnerable family and friends',
        'Know the signs of heat stroke (confusion, loss of consciousness)',
        'If you must go outside, take frequent breaks in shade',
        'Call emergency services if experiencing heat-related symptoms'
      ]
    };
    return recommendations[level] || ['Stay cool and hydrated'];
  }
}

module.exports = new HeatwaveRiskService();