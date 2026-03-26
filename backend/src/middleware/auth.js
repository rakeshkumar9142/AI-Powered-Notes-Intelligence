const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { ApiError } = require('../utils/apiError');

function authRequired(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Missing authorization token'));
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };
    return next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired token'));
  }
}

function requireRole(roles = []) {
  const roleSet = new Set(Array.isArray(roles) ? roles : [roles]);
  return (req, _res, next) => {
    if (!req.user?.role || !roleSet.has(req.user.role)) {
      return next(new ApiError(403, 'Insufficient role'));
    }
    next();
  };
}

module.exports = { authRequired, requireRole };

