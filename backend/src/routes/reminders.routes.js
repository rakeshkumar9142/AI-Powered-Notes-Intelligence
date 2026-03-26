const express = require('express');
const { authRequired } = require('../middleware/auth');
const { getToday } = require('../controllers/reminders.controller');
const { defaultRateLimit } = require('../middleware/rateLimit');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();
router.use(authRequired);
router.use(defaultRateLimit);

router.get('/today', asyncHandler(getToday));

module.exports = router;

