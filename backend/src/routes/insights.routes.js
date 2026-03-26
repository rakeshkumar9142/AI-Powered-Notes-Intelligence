const express = require('express');
const { authRequired } = require('../middleware/auth');
const insightsController = require('../controllers/insights.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { defaultRateLimit } = require('../middleware/rateLimit');

const router = express.Router();
router.use(authRequired);
router.use(defaultRateLimit);

router.get('/insights', asyncHandler(insightsController.insights));
router.get('/top-priority', asyncHandler(insightsController.topPriority));
router.get('/stale', asyncHandler(insightsController.stale));

// Extra dashboard stats (used by the frontend stats cards).
router.get('/stats', asyncHandler(insightsController.dashboardStats));

module.exports = router;

