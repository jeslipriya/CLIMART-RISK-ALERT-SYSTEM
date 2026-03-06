const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/v1/auth.routes');
const climateDataRoutes = require('./routes/v1/climateData.routes');
const alertsRoutes = require('./routes/v1/alerts.routes');
const riskDetectionRoutes = require('./routes/v1/riskDetection.routes');
const locationRoutes = require('./routes/v1/location.routes');
const dashboardRoutes = require('./routes/v1/dashboard.routes');
const chatbotRoutes = require('./routes/v1/chatbot.routes');

const { errorHandler } = require('./middleware/error.middleware');
const logger = require('./utils/logger');
const { startDataFetchCron } = require('./cron/dataFetch.cron');

const app = express();

// Security middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/v1/chatbot', chatbotRoutes);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/climate-risk-system', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  logger.info('Connected to MongoDB');
  // Start cron jobs after DB connection
  startDataFetchCron();
})
.catch((err) => {
  logger.error('MongoDB connection error:', err);
  process.exit(1);
});

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/climate-data', climateDataRoutes);
app.use('/api/v1/alerts', alertsRoutes);
app.use('/api/v1/risk-detection', riskDetectionRoutes);
app.use('/api/v1/location', locationRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware - make sure this function exists and is properly exported
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

module.exports = app;