const { ApiError } = require('../utils/apiError');

function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new ApiError(400, 'Invalid request body', result.error.flatten()));
    }
    req.body = result.data;
    next();
  };
}

function validateParams(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new ApiError(400, 'Invalid request params', result.error.flatten()));
    }
    req.params = result.data;
    next();
  };
}

module.exports = { validateBody, validateParams };

