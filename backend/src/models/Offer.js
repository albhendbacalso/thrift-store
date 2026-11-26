const mongoose = require('mongoose');
const { OFFER_STATUSES } = require('../utils/constants');

const offerSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Amounts are integer centavos
    amountCentavos: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'amountCentavos must be an integer' },
    },
    counterAmountCentavos: { type: Number, default: null },
    checkoutPriceCentavos: { type: Number, default: null },
    checkoutExpiresAt: { type: Date, default: null },
    status: { type: String, enum: OFFER_STATUSES, default: 'pending' },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

offerSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model('Offer', offerSchema);