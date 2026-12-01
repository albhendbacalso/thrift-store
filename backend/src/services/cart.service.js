const Cart = require('../models/Cart');
const Offer = require('../models/Offer');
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

// Builds the response. Items with an accepted offer use the offer price.
// Prices are summed in centavos on the server.
async function toCartView(cart, userId) {
  const rawItems = (cart?.items ?? []).filter((item) => item.product); // skip deleted products
  const now = new Date();

  const offers = await Offer.find({
    userId,
    status: 'accepted',
    checkoutExpiresAt: { $gt: now },
    product: { $in: rawItems.map((item) => item.product._id) },
  }).select('product checkoutPriceCentavos');

  const offerPriceByProduct = new Map(
    offers.map((offer) => [String(offer.product), offer.checkoutPriceCentavos])
  );

  const items = rawItems.map((item) => {
    const offerPrice = offerPriceByProduct.get(String(item.product._id));
    return {
      product: item.product,
      holdExpiresAt: item.holdExpiresAt,
      priceCentavos: offerPrice !== undefined ? offerPrice : item.product.priceCentavos,
      source: offerPrice !== undefined ? 'offer' : 'asking',
    };
  });

  const subtotalCentavos = items.reduce((sum, i) => sum + i.priceCentavos, 0);
  return { items, itemCount: items.length, subtotalCentavos };
}

async function getCart(userId) {
  await sweepExpired();
  return toCartView(await loadCart(userId), userId);
}

async function addToCart(userId, productId) {
  await sweepExpired();

  const existing = await Cart.findOne({ userId });
  if (existing && existing.items.some((i) => i.product.equals(productId))) {
    return toCartView(await loadCart(userId), userId); // already in cart, nothing to change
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
      return toCartView(await loadCart(userId), userId);
    }
    throw new AppError(409, 'ITEM_ON_HOLD', 'This item is currently held by another customer');
  }

  await Cart.findOneAndUpdate(
    { userId },
    { $push: { items: { product: productId, holdExpiresAt } } },
    { upsert: true, returnDocument: 'after' }
  );
  return toCartView(await loadCart(userId), userId);
}

async function removeFromCart(userId, productId) {
  if (!OBJECT_ID.test(productId)) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  await Cart.updateOne({ userId }, { $pull: { items: { product: productId } } });
  await productRepo.releaseHold(productId, userId);
  return toCartView(await loadCart(userId), userId);
}

module.exports = { getCart, addToCart, removeFromCart };