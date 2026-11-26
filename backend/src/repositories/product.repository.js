const Product = require('../models/Product');

async function findMany(filter, { skip, limit }) {
  return Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
}

async function count(filter) {
  return Product.countDocuments(filter);
}

async function findById(id) {
  return Product.findById(id);
}

module.exports = { findMany, count, findById };