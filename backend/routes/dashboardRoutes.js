const express = require('express');
const router = express.Router();
const { getSummary, getTrends, getCategoryAnalytics } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// All authenticated users can see summary
router.get('/summary', getSummary);

// Analyst and admin can see detailed analytics
router.get('/trends', authorize('admin', 'analyst'), getTrends);
router.get('/categories', authorize('admin', 'analyst'), getCategoryAnalytics);

module.exports = router;
