const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const { askQuestion, getHistory } = require('../../controllers/chatbot.controller');

router.post('/ask', protect, askQuestion);
router.get('/history', protect, getHistory);

module.exports = router;