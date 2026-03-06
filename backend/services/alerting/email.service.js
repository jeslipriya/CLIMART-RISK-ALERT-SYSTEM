const nodemailer = require('nodemailer');
const logger = require('../../utils/logger');

class EmailService {
  constructor() {
    this.emailAvailable = false;
    
    // Check if email credentials are provided
    if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        this.transporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT || 587,
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });
        this.emailAvailable = true;
        logger.info('Email service initialized');
      } catch (error) {
        logger.warn('Email service initialization failed, using development mode:', error.message);
      }
    } else {
      logger.info('Email service running in development mode (no email credentials)');
    }
  }

  async sendAlert(to, alertData) {
    try {
      const severityColors = {
        low: '#3b82f6',
        moderate: '#f59e0b',
        high: '#ef4444',
        critical: '#7f1d1d'
      };

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'Climate Risk Alert System <noreply@climaterisk.com>',
        to,
        subject: `[${alertData.severity.toUpperCase()}] Climate Alert: ${alertData.title}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { 
                background-color: ${severityColors[alertData.severity]}; 
                color: white; 
                padding: 20px; 
                text-align: center;
                border-radius: 5px 5px 0 0;
              }
              .content { 
                background-color: #f9f9f9; 
                padding: 20px; 
                border: 1px solid #ddd;
                border-radius: 0 0 5px 5px;
              }
              .alert-type { 
                display: inline-block; 
                padding: 5px 10px; 
                background-color: #e5e7eb; 
                border-radius: 3px;
                margin-bottom: 10px;
              }
              .severity-badge {
                display: inline-block;
                padding: 3px 8px;
                background-color: ${severityColors[alertData.severity]};
                color: white;
                border-radius: 3px;
                font-size: 12px;
                margin-left: 10px;
              }
              .recommendations {
                margin-top: 20px;
                padding: 15px;
                background-color: #fff3cd;
                border-left: 4px solid #ffc107;
              }
              .footer {
                margin-top: 20px;
                text-align: center;
                color: #666;
                font-size: 12px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Climate Risk Alert</h1>
              </div>
              <div class="content">
                <div>
                  <span class="alert-type">${alertData.type}</span>
                  <span class="severity-badge">${alertData.severity}</span>
                </div>
                
                <h2>${alertData.title}</h2>
                <p>${alertData.message}</p>
                
                ${alertData.location ? `
                  <div style="margin-top: 15px; padding: 10px; background-color: #e8f4fd; border-radius: 3px;">
                    <strong>Location:</strong> ${alertData.location.name || alertData.location.address}
                  </div>
                ` : ''}
                
                ${alertData.recommendations && alertData.recommendations.length > 0 ? `
                  <div class="recommendations">
                    <h3 style="margin-top: 0;">Recommended Actions:</h3>
                    <ul>
                      ${alertData.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                  </div>
                ` : ''}
                
                <div style="margin-top: 20px; font-size: 14px; color: #666;">
                  <p>Detected at: ${new Date(alertData.detectedAt || Date.now()).toLocaleString()}</p>
                  ${alertData.expiresAt ? `<p>Alert expires: ${new Date(alertData.expiresAt).toLocaleString()}</p>` : ''}
                </div>
              </div>
              <div class="footer">
                <p>This is an automated alert from Climate Risk Alert System.</p>
                <p>Please take appropriate actions based on the severity level.</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      // If email service is not available, log in development
      if (!this.emailAvailable || process.env.NODE_ENV === 'development') {
        console.log('\n📧 [DEV MODE] Email would be sent:');
        console.log('To:', to);
        console.log('Subject:', mailOptions.subject);
        console.log('Content preview:', alertData.message.substring(0, 100) + '...');
        console.log('-------------------\n');
        
        return {
          success: true,
          messageId: `dev-${Date.now()}`,
          status: 'sent (development mode)'
        };
      }

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email alert sent to ${to}: ${info.messageId}`);
      
      return {
        success: true,
        messageId: info.messageId,
        status: 'sent'
      };
    } catch (error) {
      logger.error('Email sending error:', error);
      
      return {
        success: false,
        error: error.message,
        status: 'failed'
      };
    }
  }

  async sendTestEmail(to) {
    const testAlert = {
      severity: 'low',
      type: 'test',
      title: 'Test Alert',
      message: 'This is a test notification from Climate Risk Alert System',
      detectedAt: new Date(),
      recommendations: ['This is a test', 'No action required']
    };
    
    return this.sendAlert(to, testAlert);
  }
}

module.exports = new EmailService();