const Product = require('../models/Product');
const { AppError } = require('../utils/errors');

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Admin view: every product, including sold and held items
async function listAllProducts() {
  return Product.find().sort({ createdAt: -1 });
}

async function createProduct(data) {
  return Product.create({
    ...data,
    description: data.description ?? '',
    imageUrls: data.imageUrls ?? [],
    status: 'available',
  });
}

async function updateProduct(productId, changes) {
  const product = OBJECT_ID.test(productId) ? await Product.findById(productId) : null;
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  Object.assign(product, changes);
  await product.save();
  return product;
}

module.exports = { listAllProducts, createProduct, updateProduct };