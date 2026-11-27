const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true }, // snapshot at purchase time
    unitPriceCentavos: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'unitPriceCentavos must be an integer' },
    },
    source: { type: String, enum: ['asking', 'offer'], required: true },
  },
  { _id: false }
);

const shippingSchema = new mongoose.Schema(
  {
    fullName: String,
    phone: String,
    addressLine: String,
    city: String,
    province: String,
    postalCode: String,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    idempotencyKey: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: { type: shippingSchema, required: true },
    subtotalCentavos: { type: Number, required: true, min: 0 },
    totalCentavos: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending_payment', 'paid', 'cancelled', 'expired','review_required'],
      default: 'pending_payment',
    },
    paymentProvider: { type: String, default: null },
    providerCheckoutId: { type: String, default: null },
    checkoutUrl: { type: String, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// A repeated checkout request with the same key cannot create a second order
orderSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });

orderSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Order', orderSchema);