const floodRiskService = require('./floodRisk.service');
const droughtRiskService = require('./droughtRisk.service');
const heatwaveRiskService = require('./heatwaveRisk.service');
const cycloneRiskService = require('./cycloneRisk.service');
const wildfireRiskService = require('./wildfireRisk.service');
const logger = require('../../utils/logger');

class RiskOrchestrator {
  constructor() {
    this.riskServices = {
      flood: floodRiskService,
      drought: droughtRiskService,
      heatwave: heatwaveRiskService,
      cyclone: cycloneRiskService,
      wildfire: wildfireRiskService
    };
  }

  async detectAllRisks(location, climateData) {
    try {
      const detectedRisks = [];

      for (const [riskType, service] of Object.entries(this.riskServices)) {
        try {
          const risk = await service.detectRisk(location, climateData);
          if (risk && risk.detected) {
            detectedRisks.push({
              type: riskType,
              ...risk
            });
          }
        } catch (error) {
          logger.error(`Error detecting ${riskType} risk:`, error);
          // Continue with other risk detections
        }
      }

      return detectedRisks;
    } catch (error) {
      logger.error('Risk orchestration error:', error);
      throw error;
    }
  }

  async getCombinedRiskLevel(location, climateData) {
    try {
      const risks = await this.detectAllRisks(location, climateData);
      
      if (risks.length === 0) {
        return { level: 'low', risks: [] };
      }

      // Get highest risk level
      const riskLevels = {
        low: 1,
        moderate: 2,
        high: 3,
        critical: 4
      };

      const highestRisk = risks.reduce((highest, current) => {
        return riskLevels[current.level] > riskLevels[highest.level] ? current : highest;
      });

      return {
        level: highestRisk.level,
        primaryRisk: highestRisk.type,
        risks: risks.map(r => ({
          type: r.type,
          level: r.level,
          confidence: r.confidence
        }))
      };
    } catch (error) {
      logger.error('Combined risk calculation error:', error);
      return { level: 'unknown', risks: [] };
    }
  }
}

module.exports = new RiskOrchestrator();