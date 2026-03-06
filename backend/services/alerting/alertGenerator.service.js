const Alert = require('../../models/Alert.model');
const User = require('../../models/User.model');
const notificationService = require('./notification.service');
const logger = require('../../utils/logger');

class AlertGenerator {
  async generateAlerts(riskEvent, userId) {
    try {
      // Get user preferences
      const user = await User.findById(userId);
      if (!user) {
        logger.error(`User not found: ${userId}`);
        return;
      }

      // Check if user wants alerts for this risk level
      const riskLevel = riskEvent.riskLevel || riskEvent.level;
      const alertThresholds = user.notificationPreferences?.alertThresholds || {
        low: true,
        moderate: true,
        high: true,
        critical: true
      };

      if (!alertThresholds[riskLevel]) {
        logger.info(`User ${userId} has disabled ${riskLevel} alerts`);
        return;
      }

      // Check if user wants alerts for this risk type
      const riskTypes = user.notificationPreferences?.riskTypes || {
        flood: true,
        drought: true,
        heatwave: true,
        cyclone: true,
        wildfire: true
      };

      if (!riskTypes[riskEvent.riskType]) {
        logger.info(`User ${userId} has disabled ${riskEvent.riskType} alerts`);
        return;
      }

      // Check if user wants alerts for this risk type
      if (!user.notificationPreferences?.riskTypes?.[riskEvent.riskType]) {
        logger.info(`User ${userId} has disabled ${riskEvent.riskType} alerts`);
        return;
      }

      // Create alert in database
      const alert = await Alert.create({
        user: userId,
        riskEvent: riskEvent._id,
        type: riskEvent.riskType,
        severity: riskEvent.riskLevel,
        title: this.generateTitle(riskEvent),
        message: this.generateMessage(riskEvent),
        location: {
          name: riskEvent.location?.name,
          coordinates: {
            lat: riskEvent.location?.coordinates?.[1],
            lng: riskEvent.location?.coordinates?.[0]
          }
        },
        recommendations: riskEvent.recommendations,
        expiresAt: this.calculateExpiry(riskEvent),
        isActive: true
      });

      // Send notifications through all enabled channels
      await notificationService.sendMultiChannelAlert(user, alert);

      logger.info(`Alert generated for user ${userId}: ${alert.title}`);
      
      return alert;
    } catch (error) {
      logger.error('Alert generation error:', error);
      throw error;
    }
  }

  generateTitle(riskEvent) {
    const type = riskEvent.riskType.charAt(0).toUpperCase() + riskEvent.riskType.slice(1);
    const level = riskEvent.riskLevel.toUpperCase();
    
    const titles = {
      flood: {
        low: 'Minor Flooding Possible',
        moderate: 'Flood Warning in Effect',
        high: 'Severe Flood Warning',
        critical: 'EMERGENCY: Catastrophic Flooding'
      },
      drought: {
        low: 'Dry Conditions',
        moderate: 'Drought Watch',
        high: 'Severe Drought Warning',
        critical: 'Extreme Drought Emergency'
      },
      heatwave: {
        low: 'Warm Weather Advisory',
        moderate: 'Heat Advisory',
        high: 'Excessive Heat Warning',
        critical: 'DANGEROUS Heat Emergency'
      },
      cyclone: {
        low: 'Tropical Disturbance',
        moderate: 'Storm Watch',
        high: 'Cyclone Warning',
        critical: 'EMERGENCY: Severe Cyclone'
      },
      wildfire: {
        low: 'Low Fire Danger',
        moderate: 'Elevated Fire Risk',
        high: 'High Fire Danger',
        critical: 'EXTREME Fire Danger'
      }
    };

    return titles[riskEvent.riskType]?.[riskEvent.riskLevel] || 
           `${type} ${level} Alert`;
  }

  generateMessage(riskEvent) {
    const location = riskEvent.location?.name || riskEvent.location?.area || 'Your area';
    
    const messages = {
      flood: `Heavy rainfall may cause flooding in ${location}. ${riskEvent.description || ''}`,
      drought: `Dry conditions persist in ${location}. ${riskEvent.description || ''}`,
      heatwave: `Dangerous heat conditions expected in ${location}. ${riskEvent.description || ''}`,
      cyclone: `Strong winds and heavy rain expected in ${location}. ${riskEvent.description || ''}`,
      wildfire: `High fire danger in ${location}. ${riskEvent.description || ''}`
    };

    return messages[riskEvent.riskType] || 
           `${riskEvent.riskType.charAt(0).toUpperCase() + riskEvent.riskType.slice(1)} risk detected in ${location}.`;
  }

  calculateExpiry(riskEvent) {
    // Set expiry based on risk type and level
    const expiryHours = {
      flood: { low: 12, moderate: 24, high: 36, critical: 48 },
      drought: { low: 168, moderate: 168, high: 336, critical: 336 }, // weeks
      heatwave: { low: 24, moderate: 48, high: 72, critical: 96 },
      cyclone: { low: 24, moderate: 48, high: 72, critical: 96 },
      wildfire: { low: 24, moderate: 48, high: 72, critical: 96 }
    };

    const hours = expiryHours[riskEvent.riskType]?.[riskEvent.riskLevel] || 24;
    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }
}

module.exports = new AlertGenerator();