const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

// Same error format as the rest of the API
function tooManyRequests(req, res) {
  res.status(429).json({
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait and try again.',
      details: null,
    },
    requestId: crypto.randomUUID(),
  });
}

// Counts only failed logins/registrations, so normal use is not blocked
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooManyRequests,
});

// Per signed-in user. Must run after requireAuth so req.user exists
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooManyRequests,
});

module.exports = { authLimiter, aiLimiter };