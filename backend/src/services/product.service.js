const productRepo = require('../repositories/product.repository');
const { AppError } = require('../utils/errors');

const OBJECT_ID = /^[a-f\d]{24}$/i;

async function listProducts(query) {
  await productRepo.releaseExpiredHolds();
  const { category, minPrice, maxPrice, page, limit } = query;

  // The public catalog shows only items that can still be bought
  const filter = { status: 'available' };
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.priceCentavos = {};
    if (minPrice !== undefined) filter.priceCentavos.$gte = minPrice;
    if (maxPrice !== undefined) filter.priceCentavos.$lte = maxPrice;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    productRepo.findMany(filter, { skip, limit }),
    productRepo.count(filter),
  ]);

  return {
    items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getProductById(id) {
  await productRepo.releaseExpiredHolds();
  if (!OBJECT_ID.test(id)) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  const product = await productRepo.findById(id);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  return product;
}

module.exports = { listProducts, getProductById };