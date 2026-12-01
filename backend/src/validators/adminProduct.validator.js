const { z } = require('zod');
const { CATEGORIES, CONDITIONS } = require('../utils/constants');

const MIN_PRICE_CENTAVOS = 2000; // PayMongo's minimum line item is ₱20

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Each photo must be a full https:// link');

const productFields = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(CATEGORIES),
  size: z.string().trim().min(1).max(20),
  condition: z.enum(CONDITIONS),
  priceCentavos: z
    .number()
    .int()
    .min(MIN_PRICE_CENTAVOS, 'Price must be at least ₱20.00')
    .max(100000000),
  imageUrls: z.array(imageUrl).max(5, 'You can add up to 5 photos'),
});

const createProductSchema = productFields;

const updateProductSchema = productFields
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to change');

module.exports = { createProductSchema, updateProductSchema };