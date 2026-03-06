const logger = require('../../utils/logger');

class SMSService {
  constructor() {
    this.twilioAvailable = false;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '+1234567890';
    
    // Check if Twilio credentials are provided
    if (process.env.TWILIO_ACCOUNT_SID && 
        process.env.TWILIO_AUTH_TOKEN && 
        process.env.TWILIO_ACCOUNT_SID.startsWith('AC')) {
      try {
        const twilio = require('twilio');
        this.client = twilio(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
        this.twilioAvailable = true;
        logger.info('Twilio SMS service initialized');
      } catch (error) {
        logger.warn('Twilio initialization failed, using development mode:', error.message);
      }
    } else {
      logger.info('SMS service running in development mode (no Twilio credentials)');
    }
  }

  async sendAlert(to, alertData) {
    try {
      // Format phone number (ensure it has country code)
      const formattedNumber = this.formatPhoneNumber(to);
      
      // Create SMS message
      const severityEmoji = {
        low: 'ℹ️',
        moderate: '⚠️',
        high: '🚨',
        critical: '‼️🚨‼️'
      };

      const message = `
${severityEmoji[alertData.severity]} CLIMATE ALERT: ${alertData.severity.toUpperCase()}
Type: ${alertData.type}
${alertData.title}

${alertData.message}

${alertData.recommendations ? 'Recommendations:\n' + alertData.recommendations.slice(0, 2).map(r => '• ' + r).join('\n') : ''}

Reply STOP to unsubscribe
      `.trim();

      // If Twilio is not available, log the message in development
      if (!this.twilioAvailable || process.env.NODE_ENV === 'development') {
        console.log('\n📱 [DEV MODE] SMS would be sent:');
        console.log('To:', formattedNumber);
        console.log('From:', this.fromNumber);
        console.log('Message:', message);
        console.log('-------------------\n');
        
        return {
          success: true,
          messageId: `dev-${Date.now()}`,
          status: 'sent (development mode)'
        };
      }

      // Send SMS using Twilio
      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: formattedNumber
      });

      logger.info(`SMS alert sent to ${formattedNumber}: ${result.sid}`);
      
      return {
        success: true,
        messageId: result.sid,
        status: result.status
      };
    } catch (error) {
      logger.error('SMS sending error:', error);
      
      // Even in production, if Twilio fails, log the message for debugging
      console.error('Failed to send SMS:', error.message);
      
      return {
        success: false,
        error: error.message,
        status: 'failed'
      };
    }
  }

  formatPhoneNumber(phone) {
    // Remove any non-numeric characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Add country code if missing (assuming US/Canada)
    if (cleaned.length === 10) {
      cleaned = '+1' + cleaned;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      cleaned = '+' + cleaned;
    } else if (!cleaned.startsWith('+')) {
      cleaned = '+' + cleaned;
    }
    
    return cleaned;
  }

  async sendTestSMS(to) {
    const testAlert = {
      severity: 'low',
      type: 'test',
      title: 'Test Alert',
      message: 'This is a test SMS from Climate Risk Alert System',
      recommendations: ['This is a test', 'No action required']
    };
    
    return this.sendAlert(to, testAlert);
  }
}

module.exports = new SMSService();