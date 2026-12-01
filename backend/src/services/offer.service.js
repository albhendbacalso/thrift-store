const Offer = require('../models/Offer');
const Cart = require('../models/Cart');
const productRepo = require('../repositories/product.repository');
const { AppError } = require('../utils/errors');

const CHECKOUT_WINDOW_MINUTES = 30;
const DEFAULT_MIN_PERCENT = 0.7;
const OBJECT_ID = /^[a-f\d]{24}$/i;
const OPEN_STATUSES = ['pending', 'countered'];

function notFound(code, message) {
  return new AppError(404, code, message);
}

// Hidden minimum: the seller's value, or 70% of the asking price by default
function minimumFor(product) {
  return product.minimumOfferCentavos ?? Math.floor(product.priceCentavos * DEFAULT_MIN_PERCENT);
}

async function loadProductOr404(id) {
  const product = OBJECT_ID.test(id) ? await productRepo.findById(id) : null;
  if (!product) throw notFound('PRODUCT_NOT_FOUND', 'Product not found');
  return product;
}

async function loadOfferOr404(id) {
  const offer = OBJECT_ID.test(id) ? await Offer.findById(id) : null;
  if (!offer) throw notFound('OFFER_NOT_FOUND', 'Offer not found');
  return offer;
}

function requireState(offer, allowed) {
  if (!allowed.includes(offer.status)) {
    throw new AppError(
      409,
      'INVALID_OFFER_STATE',
      `This offer can no longer be changed (status: ${offer.status})`
    );
  }
}

// Marks accepted offers expired once their checkout window has passed
async function expireOffers() {
  await Offer.updateMany(
    { status: 'accepted', checkoutExpiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
}

async function createOffer(userId, productId, amountCentavos) {
  await expireOffers();
  const product = await loadProductOr404(productId);

  if (product.status === 'sold') {
    throw new AppError(409, 'ITEM_SOLD', 'This item has already been sold');
  }
  if (amountCentavos >= product.priceCentavos) {
    throw new AppError(422, 'OFFER_NOT_BELOW_ASKING', 'Offer must be lower than the asking price');
  }
  if (amountCentavos < minimumFor(product)) {
    throw new AppError(422, 'OFFER_BELOW_MINIMUM', 'This offer is below the amount the seller accepts');
  }

  const existing = await Offer.findOne({
    product: product._id,
    userId,
    status: { $in: OPEN_STATUSES },
  });
  if (existing) {
    throw new AppError(409, 'OFFER_ALREADY_PENDING', 'You already have an open offer on this item');
  }

  return Offer.create({ product: product._id, userId, amountCentavos });
}

async function listMyOffers(userId) {
  await expireOffers();
  return Offer.find({ userId })
    .sort({ createdAt: -1 })
    .populate('product', 'name priceCentavos status');
}

async function listOffers(status) {
  await expireOffers();
  return Offer.find({ status })
    .sort({ createdAt: 1 }) // oldest first
    .populate('product', 'name priceCentavos status')
    .populate('userId', 'name email');
}

// Claims the item for the buyer, puts it in their cart at the offer price, and marks the offer accepted
async function acceptOffer(offer, checkoutPriceCentavos) {
  const checkoutExpiresAt = new Date(Date.now() + CHECKOUT_WINDOW_MINUTES * 60 * 1000);

  const current = await productRepo.findById(offer.product);
  if (!current) throw notFound('PRODUCT_NOT_FOUND', 'Product not found');
  if (current.status === 'sold') {
    throw new AppError(409, 'ITEM_SOLD', 'This item has already been sold');
  }

  let claimed;
  if (current.status === 'held' && current.heldBy && current.heldBy.equals(offer.userId)) {
    // The buyer already holds this item (for example, it is in their cart): extend the hold
    claimed = await productRepo.extendHold(offer.product, offer.userId, checkoutExpiresAt);
  } else {
    claimed = await productRepo.claimProduct(offer.product, offer.userId, checkoutExpiresAt);
  }

  if (!claimed) {
    throw new AppError(409, 'ITEM_ON_HOLD', 'This item is currently held by another customer');
  }

  // Put the item in the buyer's cart so checkout can pick it up.
  // Remove any old copy first so the item appears only once.
  await Cart.updateOne(
    { userId: offer.userId },
    { $pull: { items: { product: offer.product } } }
  );
  await Cart.updateOne(
    { userId: offer.userId },
    { $push: { items: { product: offer.product, holdExpiresAt: checkoutExpiresAt } } },
    { upsert: true }
  );

  offer.status = 'accepted';
  offer.checkoutPriceCentavos = checkoutPriceCentavos;
  offer.checkoutExpiresAt = checkoutExpiresAt;
  offer.decidedAt = new Date();
  await offer.save();

  // Other open offers on this item can no longer be accepted
  await Offer.updateMany(
    { product: offer.product, _id: { $ne: offer._id }, status: { $in: OPEN_STATUSES } },
    { $set: { status: 'rejected', decidedAt: new Date() } }
  );

  return offer;
}

// Customer accepts the seller's counter-offer
async function acceptCounter(userId, offerId) {
  await expireOffers();
  const offer = await loadOfferOr404(offerId);
  if (!offer.userId.equals(userId)) throw notFound('OFFER_NOT_FOUND', 'Offer not found');
  requireState(offer, ['countered']);
  return acceptOffer(offer, offer.counterAmountCentavos);
}

async function adminAccept(offerId) {
  await expireOffers();
  const offer = await loadOfferOr404(offerId);
  requireState(offer, ['pending']);
  return acceptOffer(offer, offer.amountCentavos);
}

async function adminReject(offerId) {
  await expireOffers();
  const offer = await loadOfferOr404(offerId);
  requireState(offer, OPEN_STATUSES);
  offer.status = 'rejected';
  offer.decidedAt = new Date();
  await offer.save();
  return offer;
}

async function adminCounter(offerId, counterAmountCentavos) {
  await expireOffers();
  const offer = await loadOfferOr404(offerId);
  requireState(offer, ['pending']);

  const product = await loadProductOr404(offer.product.toString());
  if (counterAmountCentavos <= offer.amountCentavos || counterAmountCentavos >= product.priceCentavos) {
    throw new AppError(
      422,
      'INVALID_COUNTER',
      'Counter must be higher than the offer and lower than the asking price'
    );
  }

  offer.status = 'countered';
  offer.counterAmountCentavos = counterAmountCentavos;
  offer.decidedAt = new Date();
  await offer.save();
  return offer;
}

module.exports = {
  createOffer,
  listMyOffers,
  listOffers,
  acceptCounter,
  adminAccept,
  adminReject,
  adminCounter,
};