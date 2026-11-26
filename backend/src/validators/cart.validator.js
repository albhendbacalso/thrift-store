const { z } = require('zod');

const addToCartSchema = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid product id'),
});

module.exports = { addToCartSchema };