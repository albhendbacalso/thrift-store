const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Offer = require('../models/Offer');
const { getPaymentProvider } = require('../patterns/paymentProviderFactory');
const { AppError } = require('../utils/errors');

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,100}$/;

function frontendUrl(path) {
  return `${process.env.FRONTEND_ORIGIN}${path}`;
}

// Builds priced lines from the cart. The server decides every price.
async function buildLines(userId, now) {
  const cart = await Cart.findOne({ userId }).populate('items.product');
  const items = (cart?.items ?? []).filter((i) => i.product);
  if (items.length === 0) {
    throw new AppError(409, 'CART_EMPTY', 'Your cart is empty');
  }

  const lines = [];
  for (const { product } of items) {
    const stillHeld =
      product.status === 'held' &&
      product.heldBy &&
      product.heldBy.equals(userId) &&
      product.holdExpiresAt > now;

    if (!stillHeld) {
      throw new AppError(
        409,
        'HOLD_EXPIRED',
        'An item in your cart is no longer reserved. Remove it and try again.',
        [{ productId: product._id.toString(), name: product.name }]
      );
    }

    // An accepted offer sets the price, if it is still within its checkout window
    const offer = await Offer.findOne({
      product: product._id,
      userId,
      status: 'accepted',
      checkoutExpiresAt: { $gt: now },
    });

    lines.push({
      product: product._id,
      name: product.name,
      unitPriceCentavos: offer ? offer.checkoutPriceCentavos : product.priceCentavos,
      source: offer ? 'offer' : 'asking',
    });
  }
  return lines;
}

// Returns { order, created }. A repeated key returns the original order with created: false.
async function createCheckout(userId, idempotencyKey, shippingAddress) {
  if (!idempotencyKey || !IDEMPOTENCY_KEY.test(idempotencyKey)) {
    throw new AppError(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Send an Idempotency-Key header (8 to 100 letters, digits, - or _)'
    );
  }

  const existing = await Order.findOne({ userId, idempotencyKey });
  if (existing) {
    if (!existing.checkoutUrl) {
      throw new AppError(409, 'CHECKOUT_IN_PROGRESS', 'This checkout is still being created. Try again shortly.');
    }
    return { order: existing, created: false };
  }

  const now = new Date();
  const lines = await buildLines(userId, now);
  const subtotalCentavos = lines.reduce((sum, l) => sum + l.unitPriceCentavos, 0);

  let order;
  try {
    order = await Order.create({
      userId,
      idempotencyKey,
      items: lines,
      shippingAddress,
      subtotalCentavos,
      totalCentavos: subtotalCentavos,
      status: 'pending_payment',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, 'CHECKOUT_IN_PROGRESS', 'This checkout is still being created. Try again shortly.');
    }
    throw err;
  }

  const provider = getPaymentProvider();
  try {
    const session = await provider.createCheckout({
      orderId: order._id.toString(),
      lineItems: lines.map((l) => ({ name: l.name, amountCentavos: l.unitPriceCentavos })),
      successUrl: frontendUrl(`/payment/success?orderId=${order._id}`),
      cancelUrl: frontendUrl(`/payment/cancelled?orderId=${order._id}`),
    });
    order.paymentProvider = provider.name;
    order.providerCheckoutId = session.checkoutId;
    order.checkoutUrl = session.checkoutUrl;
    await order.save();
  } catch (err) {
    // Remove the unfinished order so the same key can be retried
    await Order.deleteOne({ _id: order._id });
    throw err;
  }

  return { order, created: true };
}

module.exports = { createCheckout };