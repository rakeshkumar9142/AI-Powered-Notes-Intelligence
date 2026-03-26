const express = require('express');
const { authRequired } = require('../middleware/auth');
const { analyzeContact } = require('../controllers/ai.controller');
const { defaultRateLimit } = require('../middleware/rateLimit');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();
router.use(authRequired);
router.use(defaultRateLimit);
router.post('/analyze-contact', asyncHandler(analyzeContact));

module.exports = router;

