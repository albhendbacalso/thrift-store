const cartService = require('../services/cart.service');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const getCart = wrap(async (req, res) => {
  const cart = await cartService.getCart(req.user.id);
  res.status(200).json({ success: true, data: cart, meta: {} });
});

const addItem = wrap(async (req, res) => {
  const cart = await cartService.addToCart(req.user.id, req.body.productId);
  res.status(200).json({ success: true, data: cart, meta: {} });
});

const removeItem = wrap(async (req, res) => {
  const cart = await cartService.removeFromCart(req.user.id, req.params.productId);
  res.status(200).json({ success: true, data: cart, meta: {} });
});

module.exports = { getCart, addItem, removeItem };