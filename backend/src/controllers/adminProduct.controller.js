const productService = require('../services/adminProduct.service');

async function adminList(req, res, next) {
  try {
    const products = await productService.listAllProducts();
    res.status(200).json({ success: true, data: products, meta: {} });
  } catch (err) {
    next(err);
  }
}

async function adminCreate(req, res, next) {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ success: true, data: product, meta: {} });
  } catch (err) {
    next(err);
  }
}

async function adminUpdate(req, res, next) {
  try {
    const product = await productService.updateProduct(req.params.productId, req.body);
    res.status(200).json({ success: true, data: product, meta: {} });
  } catch (err) {
    next(err);
  }
}

module.exports = { adminList, adminCreate, adminUpdate };