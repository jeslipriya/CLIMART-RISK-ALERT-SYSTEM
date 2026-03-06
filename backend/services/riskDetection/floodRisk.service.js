const { THRESHOLDS, RISK_LEVELS } = require('../../config/constants');
const logger = require('../../utils/logger');

class FloodRiskService {
  constructor() {
    this.thresholds = THRESHOLDS.RAINFALL;
    this.name = 'flood';
  }

  async detectRisk(location, climateData) {
    try {
      const precipitation = climateData.precipitation?.value || 0;
      const humidity = climateData.humidity?.value || 0;
      const soilMoisture = climateData.soil?.moisture || 0;

      // Check for heavy rainfall
      const isHeavyRain = precipitation >= this.thresholds.HEAVY_RAIN;
      const isExtremeRain = precipitation >= this.thresholds.EXTREME_RAIN;

      // Check for high humidity and saturation
      const isHighHumidity = humidity >= THRESHOLDS.HUMIDITY.VERY_HIGH;
      const isSoilSaturated = soilMoisture >= 80; // 80% soil moisture threshold

      // Calculate risk level based on multiple factors
      let riskLevel = RISK_LEVELS.LOW;
      let confidence = 0;
      let detected = false;

      if (isExtremeRain) {
        riskLevel = RISK_LEVELS.CRITICAL;
        confidence = 90;
        detected = true;
      } else if (isHeavyRain && (isHighHumidity || isSoilSaturated)) {
        riskLevel = RISK_LEVELS.HIGH;
        confidence = 75;
        detected = true;
      } else if (isHeavyRain) {
        riskLevel = RISK_LEVELS.MODERATE;
        confidence = 60;
        detected = true;
      } else if (precipitation > 25 && isHighHumidity) { // 25mm rain with high humidity
        riskLevel = RISK_LEVELS.LOW;
        confidence = 40;
        detected = true;
      }

      if (!detected) {
        return { detected: false };
      }

      // Check historical flood risk for location
      const hasFloodHistory = await this.checkFloodHistory(location);

      // Adjust confidence based on historical data
      if (hasFloodHistory) {
        confidence = Math.min(confidence + 10, 100);
      }

      const severity = this.calculateSeverity(precipitation, humidity);
      const probability = this.calculateProbability(precipitation, isSoilSaturated);

      return {
        detected: true,
        level: riskLevel,
        confidence,
        severity,
        probability,
        description: this.getDescription(riskLevel, precipitation),
        recommendations: this.getRecommendations(riskLevel),
        thresholds: {
          currentRainfall: precipitation,
          heavyRainThreshold: this.thresholds.HEAVY_RAIN,
          extremeRainThreshold: this.thresholds.EXTREME_RAIN,
          humidity: humidity,
          soilMoisture: soilMoisture
        }
      };
    } catch (error) {
      logger.error('Flood risk detection error:', error);
      return { detected: false, error: error.message };
    }
  }

  calculateSeverity(precipitation, humidity) {
    // Scale from 1-10
    let severity = 1;
    
    if (precipitation >= this.thresholds.EXTREME_RAIN) {
      severity = 10;
    } else if (precipitation >= this.thresholds.HEAVY_RAIN) {
      severity = 7 + (humidity > 85 ? 2 : 0);
    } else if (precipitation > 25) {
      severity = 4 + (humidity > 85 ? 2 : 0);
    }

    return Math.min(severity, 10);
  }

  calculateProbability(precipitation, isSoilSaturated) {
    let probability = 0;
    
    if (precipitation >= this.thresholds.EXTREME_RAIN) {
      probability = 90 + (isSoilSaturated ? 5 : 0);
    } else if (precipitation >= this.thresholds.HEAVY_RAIN) {
      probability = 60 + (isSoilSaturated ? 20 : 0);
    } else if (precipitation > 25) {
      probability = 30 + (isSoilSaturated ? 15 : 0);
    }

    return Math.min(probability, 100);
  }

  async checkFloodHistory(location) {
    // This would typically check historical flood data
    // For now, return false as placeholder
    return false;
  }

  getDescription(level, rainfall) {
    const descriptions = {
      low: `Light flood risk with ${rainfall}mm rainfall. Monitor conditions.`,
      moderate: `Moderate flood risk with ${rainfall}mm rainfall. Stay alert.`,
      high: `High flood risk with ${rainfall}mm rainfall. Prepare for possible flooding.`,
      critical: `CRITICAL flood risk with ${rainfall}mm rainfall. Take immediate action!`
    };
    return descriptions[level] || 'Flood risk detected';
  }

  getRecommendations(level) {
    const recommendations = {
      low: [
        'Monitor weather updates',
        'Keep emergency kit ready',
        'Stay informed about local conditions'
      ],
      moderate: [
        'Avoid low-lying areas',
        'Move valuables to higher ground',
        'Prepare for possible evacuation',
        'Keep important documents handy'
      ],
      high: [
        'Evacuate if in flood-prone area',
        'Move to higher ground immediately',
        'Avoid driving through flooded roads',
        'Follow local authorities instructions',
        'Charge emergency devices'
      ],
      critical: [
        'IMMEDIATE EVACUATION required',
        'Move to highest floor or roof',
        'Do NOT attempt to drive',
        'Stay tuned to emergency broadcasts',
        'Help others if safe to do so'
      ]
    };
    return recommendations[level] || ['Stay informed and stay safe'];
  }
}

module.exports = new FloodRiskService();