const crypto = require('crypto');
const { AppError } = require('../utils/errors');

function errorHandler(err, req, res, next) {
  const requestId = crypto.randomUUID();

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
      requestId,
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { code: 'MALFORMED_JSON', message: 'Request body is not valid JSON', details: null },
      requestId,
    });
  }

  console.error(`[${requestId}]`, err); // full error goes to the server log only
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong', details: null },
    requestId,
  });
}

module.exports = { errorHandler };