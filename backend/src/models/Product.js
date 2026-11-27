const mongoose = require('mongoose');
const { CATEGORIES, CONDITIONS, PRODUCT_STATUSES } = require('../utils/constants');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    size: { type: String, required: true, trim: true },
    condition: { type: String, enum: CONDITIONS, required: true },
    measurements: {
      chestCm: { type: Number, min: 0 },
      lengthCm: { type: Number, min: 0 },
      waistCm: { type: Number, min: 0 },
    },
    minimumOfferCentavos: { type: Number, min: 0, select: false }, // hidden seller minimum
    // Money is always an integer number of centavos (₱850.00 = 85000)
    priceCentavos: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'priceCentavos must be an integer' },
    },
    imageUrls: { type: [String], default: [] },
    // Thrift items are one-of-one. Status changes to "held" or "sold" when claimed.
    status: { type: String, enum: PRODUCT_STATUSES, default: 'available' },
    heldBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    soldOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    holdExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

productSchema.index({ status: 1, category: 1 });

productSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.heldBy; // do not expose who is holding an item
    delete ret.minimumOfferCentavos;
    return ret;
  },
});

module.exports = mongoose.model('Product', productSchema);