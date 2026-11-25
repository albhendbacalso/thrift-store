const { AppError } = require('../utils/errors');

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError(422, 'VALIDATION_FAILED', 'Request validation failed', details));
    }
    req.body = result.data; // strips unknown fields such as "role"
    next();
  };
}

module.exports = { validate };