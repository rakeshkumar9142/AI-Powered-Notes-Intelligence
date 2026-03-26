const express = require('express');
const { register, login, me } = require('../controllers/auth.controller');
const { authRequired } = require('../middleware/auth');
const { defaultRateLimit } = require('../middleware/rateLimit');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.post('/register', defaultRateLimit, asyncHandler(register));
router.post('/login', defaultRateLimit, asyncHandler(login));
router.get('/me', authRequired, asyncHandler(me));

module.exports = router;

