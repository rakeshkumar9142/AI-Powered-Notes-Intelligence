const { ApiError } = require('../utils/apiError');

// Express error handling middleware (must have 4 args).
function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        details: err.details,
      },
    });
  }

  const statusCode = 500;

  // Convert common Mongoose cast issues into safe 400s.
  if (err && (err.name === 'CastError' || err.code === 11000)) {
    // eslint-disable-next-line no-console
    console.error('API error (cast/dup):', {
      message: err.message,
      name: err.name,
      code: err.code,
      stack: err.stack,
      method: req?.method,
      url: req?.originalUrl,
    });
    return res.status(err.name === 'CastError' ? 400 : 409).json({
      error: {
        message: err.name === 'CastError' ? 'Invalid identifier' : 'Duplicate resource',
        details: err?.keyValue || err?.path ? { path: err.path } : undefined,
      },
    });
  }

  // Avoid leaking internal errors in production.
  const isProd = process.env.NODE_ENV === 'production';

  // eslint-disable-next-line no-console
  console.error('API error:', {
    message: err?.message,
    stack: err?.stack,
    method: req?.method,
    url: req?.originalUrl,
  });

  return res.status(statusCode).json({
    error: {
      message: isProd ? 'Internal server error' : err?.message || 'Internal server error',
    },
  });
}

module.exports = { errorHandler };

