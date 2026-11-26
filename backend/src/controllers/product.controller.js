const productService = require('../services/product.service');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const list = wrap(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.validatedQuery);
  res.status(200).json({ success: true, data: items, meta });
});

const getById = wrap(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  res.status(200).json({ success: true, data: product, meta: {} });
});

module.exports = { list, getById };