const { THRESHOLDS, RISK_LEVELS } = require('../../config/constants');
const logger = require('../../utils/logger');

class CycloneRiskService {
  constructor() {
    this.name = 'cyclone';
  }

  async detectRisk(location, climateData) {
    try {
      const windSpeed = climateData.wind?.speed || 0;
      const windGusts = climateData.wind?.gusts || 0;
      const pressure = climateData.pressure?.value || 1013;
      const precipitation = climateData.precipitation?.value || 0;

      // Convert m/s to km/h for easier thresholds
      const windSpeedKmh = windSpeed * 3.6;
      const windGustsKmh = windGusts * 3.6;

      // Check for storm/cyclone conditions
      const isStorm = windSpeedKmh >= THRESHOLDS.WIND.STORM_WARNING;
      const isCyclone = windSpeedKmh >= THRESHOLDS.WIND.CYCLONE_WARNING;
      const isExtreme = windSpeedKmh >= THRESHOLDS.WIND.EXTREME_WIND;
      
      // Rapid pressure drop indicates cyclone formation
      const pressureDrop = 1013 - pressure; // Simplified - would need historical

      let riskLevel = RISK_LEVELS.LOW;
      let confidence = 0;
      let detected = false;

      if (isExtreme || (isCyclone && pressureDrop > 20)) {
        riskLevel = RISK_LEVELS.CRITICAL;
        confidence = 95;
        detected = true;
      } else if (isCyclone || (isStorm && pressureDrop > 15)) {
        riskLevel = RISK_LEVELS.HIGH;
        confidence = 80;
        detected = true;
      } else if (isStorm || (windSpeedKmh >= 50 && pressureDrop > 10)) {
        riskLevel = RISK_LEVELS.MODERATE;
        confidence = 60;
        detected = true;
      } else if (windSpeedKmh >= 40 && precipitation > 20) {
        riskLevel = RISK_LEVELS.LOW;
        confidence = 40;
        detected = true;
      }

      if (!detected) {
        return { detected: false };
      }

      return {
        detected: true,
        level: riskLevel,
        confidence,
        severity: this.calculateSeverity(windSpeedKmh, pressureDrop),
        probability: this.calculateProbability(windSpeedKmh, pressureDrop),
        description: this.getDescription(riskLevel, windSpeedKmh, pressure),
        recommendations: this.getRecommendations(riskLevel, windSpeedKmh),
        thresholds: {
          currentWindSpeed: windSpeedKmh,
          currentWindGusts: windGustsKmh,
          currentPressure: pressure,
          pressureDrop,
          stormThreshold: THRESHOLDS.WIND.STORM_WARNING,
          cycloneThreshold: THRESHOLDS.WIND.CYCLONE_WARNING
        }
      };
    } catch (error) {
      logger.error('Cyclone risk detection error:', error);
      return { detected: false, error: error.message };
    }
  }

  calculateSeverity(windSpeed, pressureDrop) {
    let severity = 1;
    
    if (windSpeed >= THRESHOLDS.WIND.EXTREME_WIND) severity += 5;
    else if (windSpeed >= THRESHOLDS.WIND.CYCLONE_WARNING) severity += 4;
    else if (windSpeed >= THRESHOLDS.WIND.STORM_WARNING) severity += 3;
    
    if (pressureDrop > 30) severity += 2;
    else if (pressureDrop > 20) severity += 1;
    
    return Math.min(severity, 10);
  }

  calculateProbability(windSpeed, pressureDrop) {
    let probability = 30;
    
    if (windSpeed >= THRESHOLDS.WIND.EXTREME_WIND) probability += 40;
    else if (windSpeed >= THRESHOLDS.WIND.CYCLONE_WARNING) probability += 30;
    else if (windSpeed >= THRESHOLDS.WIND.STORM_WARNING) probability += 20;
    
    if (pressureDrop > 30) probability += 15;
    else if (pressureDrop > 20) probability += 10;
    
    return Math.min(probability, 100);
  }

  getDescription(level, windSpeed, pressure) {
    const descriptions = {
      low: `Low cyclone risk. Wind speed: ${windSpeed.toFixed(1)} km/h, Pressure: ${pressure} hPa. Monitor conditions.`,
      moderate: `Moderate cyclone risk. Wind speed: ${windSpeed.toFixed(1)} km/h, Pressure: ${pressure} hPa. Stay alert.`,
      high: `High cyclone risk. Wind speed: ${windSpeed.toFixed(1)} km/h, Pressure: ${pressure} hPa. Prepare for possible impact.`,
      critical: `CRITICAL cyclone warning! Wind speed: ${windSpeed.toFixed(1)} km/h, Pressure: ${pressure} hPa. Take immediate shelter!`
    };
    return descriptions[level] || 'Cyclone risk detected';
  }

  getRecommendations(level, windSpeed) {
    const recommendations = {
      low: [
        'Stay informed about weather updates',
        'Secure loose outdoor items',
        'Review your emergency plan'
      ],
      moderate: [
        'Avoid coastal and low-lying areas',
        'Stock up on emergency supplies',
        'Charge all electronic devices',
        'Prepare to evacuate if needed'
      ],
      high: [
        'Evacuate if in vulnerable areas',
        'Move to designated shelter',
        'Stay away from windows',
        'Fill vehicles with fuel',
        'Have important documents ready'
      ],
      critical: [
        'IMMEDIATE SHELTER REQUIRED',
        'Stay in interior room away from windows',
        'Do NOT venture outside',
        'Listen to emergency broadcasts',
        'Use text messages to communicate',
        'Be ready for power outages'
      ]
    };
    return recommendations[level] || ['Stay safe and monitor conditions'];
  }
}

module.exports = new CycloneRiskService();