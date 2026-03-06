const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth.middleware');
const {
  getAlerts,
  getAlertById,
  markAsRead,
  acknowledgeAlert,
  dismissAlert,
  getUnreadCount,
  updateAlertPreferences,
  testNotification,
  bulkUpdateAlerts
} = require('../../controllers/alerts.controller');

router.use(protect); // All routes require authentication

router.get('/', getAlerts);
router.get('/unread/count', getUnreadCount);
router.put('/preferences', updateAlertPreferences);
router.post('/test', testNotification);
router.put('/bulk', bulkUpdateAlerts);

router.get('/:id', getAlertById);
router.put('/:id/read', markAsRead);
router.put('/:id/acknowledge', acknowledgeAlert);
router.put('/:id/dismiss', dismissAlert);

module.exports = router;