const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
// Import auth middleware if you have it implemented, to secure these routes
// const { protect } = require('../middleware/authMiddleware'); 

// For now, we will assume routes are protected or public based on your current auth setup.
// Ideally, add 'protect' middleware here.

router.post('/mood-analysis', aiController.analyzeMood);
router.post('/health-insights', aiController.generateHealthInsights);
router.post('/chat', aiController.chatWithAssistant);

module.exports = router;
