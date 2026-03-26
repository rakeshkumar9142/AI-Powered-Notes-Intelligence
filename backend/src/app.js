const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth.routes');
const contactsRoutes = require('./routes/contacts.routes');
const aiRoutes = require('./routes/ai.routes');
const remindersRoutes = require('./routes/reminders.routes');
const insightsRoutes = require('./routes/insights.routes');
const { env } = require('./config/env');
const { errorHandler } = require('./middleware/error');

const { ApiError } = require('./utils/apiError');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '2mb' }));
  app.use(
    cors({
      origin: env.CORS_ORIGIN || '*',
      credentials: Boolean(env.CORS_ORIGIN),
    })
  );
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.get('/health', (_req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/reminders', remindersRoutes);
  app.use('/api/contacts', insightsRoutes);
  app.use('/api/contacts', contactsRoutes);

  // 404
  app.use((_req, _res, next) => next(new ApiError(404, 'Route not found')));

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };

