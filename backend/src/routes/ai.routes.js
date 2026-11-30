const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { discoverSchema } = require('../validators/ai.validator');
const { discover } = require('../controllers/ai.controller');

const router = express.Router();

router.post('/discover', requireAuth, validate(discoverSchema), discover);

module.exports = router;