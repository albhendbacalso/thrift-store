const { z } = require('zod');
const { OFFER_STATUSES } = require('../utils/constants');

const createOfferSchema = z.object({
  amountCentavos: z.number().int().positive(),
});

const counterOfferSchema = z.object({
  counterAmountCentavos: z.number().int().positive(),
});

const adminOfferQuerySchema = z.object({
  status: z.enum(OFFER_STATUSES).default('pending'),
});

module.exports = { createOfferSchema, counterOfferSchema, adminOfferQuerySchema };