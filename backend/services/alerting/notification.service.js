const emailService = require('./email.service');
const smsService = require('./sms.service');
const pushService = require('./pushNotification.service');
const Alert = require('../../models/Alert.model');
const logger = require('../../utils/logger');

class NotificationService {
  constructor() {
    this.channels = {
      email: emailService,
      sms: smsService,
      push: pushService
    };
  }

  async sendNotification(user, alertData, channel) {
    try {
      const service = this.channels[channel];
      if (!service) {
        throw new Error(`Unsupported notification channel: ${channel}`);
      }

      // Check if user has enabled this channel
      if (!user.notificationPreferences?.[channel]) {
        logger.info(`User ${user._id} has disabled ${channel} notifications`);
        return { status: 'skipped', reason: 'disabled by user' };
      }

      // Check if alert severity is within user's preferences
      const severity = alertData.severity;
      if (!user.notificationPreferences?.alertThresholds?.[severity]) {
        logger.info(`User ${user._id} has disabled ${severity} severity alerts`);
        return { status: 'skipped', reason: 'severity threshold not met' };
      }

      // Send notification based on channel
      let result;
      switch (channel) {
        case 'email':
          if (user.email) {
            result = await service.sendAlert(user.email, alertData);
          }
          break;
        case 'sms':
          if (user.phoneNumber) {
            result = await service.sendAlert(user.phoneNumber, alertData);
          }
          break;
        case 'push':
          result = await service.sendAlert(user._id, alertData);
          break;
        default:
          throw new Error(`Channel ${channel} not implemented`);
      }

      return {
        status: 'sent',
        channel,
        timestamp: new Date(),
        result
      };
    } catch (error) {
      logger.error(`Notification error (${channel}):`, error);
      return {
        status: 'failed',
        channel,
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  async sendMultiChannelAlert(user, alertData) {
    const results = [];
    const channels = ['email', 'sms', 'push'];

    for (const channel of channels) {
      const result = await this.sendNotification(user, alertData, channel);
      results.push(result);
      
      // Update alert document with notification attempt
      if (alertData._id) {
        await Alert.findByIdAndUpdate(alertData._id, {
          $push: {
            sentVia: {
              channel,
              sentAt: result.timestamp,
              status: result.status,
              error: result.error
            }
          }
        });
      }
    }

    return results;
  }

  async sendBulkNotifications(users, alertData) {
    const promises = users.map(user => this.sendMultiChannelAlert(user, alertData));
    return Promise.allSettled(promises);
  }
}

module.exports = new NotificationService();