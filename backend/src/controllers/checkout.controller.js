const checkoutService = require('../services/checkout.service');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const create = wrap(async (req, res) => {
  const { order, created } = await checkoutService.createCheckout(
    req.user.id,
    req.get('Idempotency-Key'),
    req.body.shippingAddress
  );
  res.status(created ? 201 : 200).json({
    success: true,
    data: { order, checkoutUrl: order.checkoutUrl },
    meta: { idempotentReplay: !created },
  });
});

module.exports = { create };