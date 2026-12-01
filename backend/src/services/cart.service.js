const Cart = require('../models/Cart');
const productRepo = require('../repositories/product.repository');
const { AppError } = require('../utils/errors');

const HOLD_MINUTES = 15;
const OBJECT_ID = /^[a-f\d]{24}$/i;

// Releases expired holds on products and removes them from carts
async function sweepExpired() {
  const now = new Date();
  await productRepo.releaseExpiredHolds();
  await Cart.updateMany(
    { 'items.holdExpiresAt': { $lte: now } },
    { $pull: { items: { holdExpiresAt: { $lte: now } } } }
  );
}

async function loadCart(userId) {
  return Cart.findOne({ userId }).populate('items.product');
}

// Builds the response. Prices are summed in centavos on the server.
function toCartView(cart) {
  const items = (cart?.items ?? [])
    .filter((item) => item.product) // skip items whose product was deleted
    .map((item) => ({ product: item.product, holdExpiresAt: item.holdExpiresAt }));
  const subtotalCentavos = items.reduce((sum, i) => sum + i.product.priceCentavos, 0);
  return { items, itemCount: items.length, subtotalCentavos };
}

async function getCart(userId) {
  await sweepExpired();
  return toCartView(await loadCart(userId));
}

async function addToCart(userId, productId) {
  await sweepExpired();

  const existing = await Cart.findOne({ userId });
  if (existing && existing.items.some((i) => i.product.equals(productId))) {
    return toCartView(await loadCart(userId)); // already in cart, nothing to change
  }

  const holdExpiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
  const claimed = await productRepo.claimProduct(productId, userId, holdExpiresAt);

  if (!claimed) {
    const product = await productRepo.findById(productId);
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
    if (product.status === 'sold') {
      throw new AppError(409, 'ITEM_SOLD', 'This item has already been sold');
    }
    if (product.heldBy && product.heldBy.equals(userId)) {
      // Already held by this user (for example, after an accepted offer): add it to the cart
      await Cart.findOneAndUpdate(
        { userId },
        { $push: { items: { product: productId, holdExpiresAt: product.holdExpiresAt } } },
        { upsert: true, returnDocument: 'after' }
      );
      return toCartView(await loadCart(userId));
    }
    throw new AppError(409, 'ITEM_ON_HOLD', 'This item is currently held by another customer');
  }

  await Cart.findOneAndUpdate(
    { userId },
    { $push: { items: { product: productId, holdExpiresAt } } },
    { upsert: true, returnDocument: 'after' }
  );

  return toCartView(await loadCart(userId));
}

async function removeFromCart(userId, productId) {
  if (!OBJECT_ID.test(productId)) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  await Cart.updateOne({ userId }, { $pull: { items: { product: productId } } });
  await productRepo.releaseHold(productId, userId);
  return toCartView(await loadCart(userId));
}

module.exports = { getCart, addToCart, removeFromCart };