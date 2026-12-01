const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { listMyOrders, getMyOrder } = require('../controllers/order.controller');

const router = express.Router();

router.get('/', requireAuth, listMyOrders);
router.get('/:id', requireAuth, getMyOrder);

module.exports = router;