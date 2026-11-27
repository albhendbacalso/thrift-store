const { z } = require('zod');

const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{7,20}$/, 'Enter a valid phone number'),
  addressLine: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  province: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^\d{4}$/, 'Postal code must be 4 digits'),
});

const checkoutSchema = z.object({
  shippingAddress: shippingAddressSchema,
});

module.exports = { checkoutSchema };