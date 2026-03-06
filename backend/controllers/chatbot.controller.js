const ChatbotService = require('../services/chatbot/chatbot.service');
const ClimateData = require('../models/ClimateData.model');
const Location = require('../models/Location.model');
const RiskEvent = require('../models/RiskEvent.model');
const User = require('../models/User.model');

const askQuestion = async (req, res) => {
  try {
    const { question, locationId } = req.body;
    const userId = req.user.id;

    console.log('\n📨 ===== CHATBOT REQUEST RECEIVED =====');
    console.log('User ID:', userId);
    console.log('Question:', question);

    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Question is required'
      });
    }

    // Get user details
    const user = await User.findById(userId).select('name email');
    
    // Get user's location
    let location;
    if (locationId) {
      location = await Location.findOne({ _id: locationId, user: userId });
    } else {
      location = await Location.findOne({ user: userId, isDefault: true });
    }

    if (!location) {
      // Try to find any location for this user
      location = await Location.findOne({ user: userId });
      if (!location) {
        return res.status(404).json({
          success: false,
          error: 'No location found. Please add a location in settings.'
        });
      }
    }

    console.log('📍 Location found:', location.name || location.address?.city);

    // Get current climate data - with error handling
    let climateData = null;
    try {
      climateData = await ClimateData.findOne({
        'location.coordinates': [location.coordinates.lng, location.coordinates.lat],
        timestamp: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
      }).sort({ timestamp: -1 });
      
      console.log('🌡️ Climate data found:', climateData ? 'Yes' : 'No');
    } catch (climateError) {
      console.log('⚠️ Error fetching climate data:', climateError.message);
    }

    // Get active risks - WITH PROPER ERROR HANDLING
    let activeRisks = [];
    try {
      console.log('🔍 Fetching active risks...');
      
      // SIMPLE QUERY - no geospatial complexity
      activeRisks = await RiskEvent.find({
        status: 'active'
      })
      .sort({ detectedAt: -1 })
      .limit(5)
      .lean(); // Use lean() for better performance
      
      console.log(`✅ Found ${activeRisks.length} active risks`);
      
    } catch (riskError) {
      console.log('⚠️ Error fetching risks (non-critical):', riskError.message);
      // Continue without risks - don't let this break the chatbot
      activeRisks = [];
    }

    // Prepare data for AI - ensure it's always valid
    const fullClimateData = {
      temperature: climateData?.temperature || { current: 'unknown' },
      humidity: climateData?.humidity || { value: 'unknown' },
      wind: climateData?.wind || { speed: 'unknown' },
      precipitation: climateData?.precipitation || { value: 0 },
      airQuality: climateData?.airQuality || { aqi: 'unknown' },
      risks: activeRisks || []
    };

    console.log('📦 Sending to AI with:', {
      hasClimateData: !!climateData,
      risksCount: activeRisks.length,
      temperature: fullClimateData.temperature.current
    });

    // Get AI response
    const result = await ChatbotService.generateResponse(
      question,
      fullClimateData,
      location,
      user
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to generate response',
        response: result.response || 'I encountered an error. Please try again.'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        question,
        answer: result.response,
        location: location.name || location.address?.city || 'your area',
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Chatbot controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process your question',
      response: 'Sorry, I encountered a technical issue. Please try again.'
    });
  }
};

const getHistory = async (req, res) => {
  res.status(200).json({
    success: true,
    data: []
  });
};

module.exports = {
  askQuestion,
  getHistory
};