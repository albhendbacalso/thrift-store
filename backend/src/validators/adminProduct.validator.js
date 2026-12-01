const { z } = require('zod');
const { CATEGORIES, CONDITIONS } = require('../utils/constants');

const MIN_PRICE_CENTAVOS = 2000; // PayMongo's minimum line item is ₱20
const MAX_PHOTO_CHARS = 400000; // about 300 KB of JPEG data after the browser resizes it

const JPEG_DATA_URL = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const HTTPS_URL = /^https:\/\/\S+$/;

// Uploaded photos arrive as JPEG data URLs. Older https links are still accepted.
const photo = z
  .string()
  .max(MAX_PHOTO_CHARS, 'A photo is too large. Try a smaller image.')
  .refine(
    (value) => JPEG_DATA_URL.test(value) || HTTPS_URL.test(value),
    'Photos must be uploaded images'
  );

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
  imageUrls: z.array(photo).max(5, 'You can add up to 5 photos'),
});

const createProductSchema = productFields;

const updateProductSchema = productFields
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to change');

module.exports = { createProductSchema, updateProductSchema };