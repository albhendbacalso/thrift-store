const { AppError } = require('../utils/errors');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new AppError(422, 'VALIDATION_FAILED', 'Request validation failed', details));
    }
    // Body is replaced so unknown fields such as "role" are stripped.
    // Query is stored separately because Express 5 makes req.query read-only.
    if (source === 'body') req.body = result.data;
    else req.validatedQuery = result.data;
    next();
  };
}

module.exports = { validate };