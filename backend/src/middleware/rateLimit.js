const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const defaultRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { defaultRateLimit };

