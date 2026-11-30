const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getMyOrder } = require('../controllers/order.controller');

const router = express.Router();

router.get('/:id', requireAuth, getMyOrder);

module.exports = router;