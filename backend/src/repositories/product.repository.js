const Product = require('../models/Product');

const HELD_CLEAR = { status: 'available', heldBy: null, holdExpiresAt: null };

async function findMany(filter, { skip, limit }) {
  return Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
}

async function count(filter) {
  return Product.countDocuments(filter);
}

async function findById(id) {
  return Product.findById(id);
}

// Atomic claim: succeeds only if the item is free or its hold has expired.
async function claimProduct(productId, userId, holdExpiresAt) {
  const now = new Date();
  return Product.findOneAndUpdate(
    {
      _id: productId,
      $or: [
        { status: 'available' },
        { status: 'held', holdExpiresAt: { $lte: now } },
      ],
    },
    { $set: { status: 'held', heldBy: userId, holdExpiresAt } },
    { new: true }
  );
}

// Releases a hold only if this user holds it
async function releaseHold(productId, userId) {
  return Product.updateOne(
    { _id: productId, status: 'held', heldBy: userId },
    { $set: HELD_CLEAR }
  );
}

// Frees every item whose hold has passed its 15 minutes
async function releaseExpiredHolds() {
  return Product.updateMany(
    { status: 'held', holdExpiresAt: { $lte: new Date() } },
    { $set: HELD_CLEAR }
  );
}

module.exports = { findMany, count, findById, claimProduct, releaseHold, releaseExpiredHolds };