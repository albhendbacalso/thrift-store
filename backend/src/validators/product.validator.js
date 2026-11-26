const { z } = require('zod');
const { CATEGORIES } = require('../utils/constants');

const listProductsQuerySchema = z
  .object({
    category: z.enum(CATEGORIES).optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice must be less than or equal to maxPrice', path: ['maxPrice'] }
  );

module.exports = { listProductsQuerySchema };