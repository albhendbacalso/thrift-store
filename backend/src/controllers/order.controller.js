const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');

function sendNotFound(req, res) {
  return res.status(404).json({
    success: false,
    error: {
      code: 'ORDER_NOT_FOUND',
      message: 'Order not found.',
      details: null,
    },
    requestId: req.id ?? crypto.randomUUID(),
  });
}

// Lists the logged-in user's orders, newest first
async function listMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .select('status items totalCentavos createdAt paidAt')
      .lean();
    res.json({ success: true, data: orders, meta: {} });
  } catch (err) {
    next(err);
  }
}

// Returns one order, but only if it belongs to the logged-in user.
// Other customers' orders get the same 404 as a missing order.
async function getMyOrder(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendNotFound(req, res);
    }

    const order = await Order.findOne({ _id: id, userId: req.user.id })
      .select('status items subtotalCentavos totalCentavos shippingAddress paidAt createdAt')
      .lean();

    if (!order) {
      return sendNotFound(req, res);
    }

    res.json({ success: true, data: order, meta: {} });
  } catch (err) {
    next(err);
  }
}

module.exports = { listMyOrders, getMyOrder };