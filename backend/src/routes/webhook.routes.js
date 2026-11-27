const express = require('express');
const { paymongo } = require('../controllers/webhook.controller');

const router = express.Router();

// Raw body is required for signature checking, so this route must not use express.json
router.post('/paymongo', express.raw({ type: 'application/json', limit: '100kb' }), paymongo);

module.exports = router;