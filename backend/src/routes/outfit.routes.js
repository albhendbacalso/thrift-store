const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const { createOutfit } = require('../controllers/outfit.controller');

const router = express.Router();

// aiLimiter must run after requireAuth, because it counts requests per user.
router.post('/', requireAuth, aiLimiter, createOutfit);

module.exports = router;