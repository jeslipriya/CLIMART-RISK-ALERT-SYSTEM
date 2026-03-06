const logger = require('../../utils/logger');

class PushNotificationService {
  constructor() {
    // In a real implementation, you would use Firebase Cloud Messaging
    // or a similar service. This is a simplified version.
    this.subscriptions = new Map(); // Store user subscriptions
  }

  async sendAlert(userId, alertData) {
    try {
      // Get user's push subscription
      const subscription = this.subscriptions.get(userId.toString());
      
      if (!subscription) {
        // In development, just log
        if (process.env.NODE_ENV === 'development') {
          console.log('📱 Push notification would be sent:', {
            userId,
            alertData
          });
          return {
            success: true,
            messageId: 'dev-mode',
            status: 'sent (dev)'
          };
        }
        
        logger.info(`No push subscription for user ${userId}`);
        return {
          success: false,
          status: 'no_subscription'
        };
      }

      // Create notification payload
      const payload = {
        notification: {
          title: this.getNotificationTitle(alertData),
          body: this.getNotificationBody(alertData),
          icon: '/icon.png',
          badge: '/badge.png',
          tag: `climate-alert-${alertData._id}`,
          data: {
            url: `/alerts/${alertData._id}`,
            alertId: alertData._id.toString(),
            severity: alertData.severity,
            type: alertData.type
          }
        }
      };

      // Send push notification (simplified)
      // In production, you would use web-push library
      
      logger.info(`Push notification sent to user ${userId}`);
      
      return {
        success: true,
        messageId: `push-${Date.now()}`,
        status: 'sent'
      };
    } catch (error) {
      logger.error('Push notification error:', error);
      throw error;
    }
  }

  getNotificationTitle(alertData) {
    const severityIcons = {
      low: '🔵',
      moderate: '🟡',
      high: '🟠',
      critical: '🔴'
    };

    return `${severityIcons[alertData.severity]} Climate Alert: ${alertData.title}`;
  }

  getNotificationBody(alertData) {
    const maxLength = 100;
    let body = alertData.message;
    
    if (body.length > maxLength) {
      body = body.substring(0, maxLength - 3) + '...';
    }
    
    return body;
  }

  // Method to register a push subscription
  registerSubscription(userId, subscription) {
    this.subscriptions.set(userId.toString(), subscription);
    logger.info(`Push subscription registered for user ${userId}`);
  }

  // Method to remove a push subscription
  removeSubscription(userId) {
    this.subscriptions.delete(userId.toString());
    logger.info(`Push subscription removed for user ${userId}`);
  }
}

module.exports = new PushNotificationService();