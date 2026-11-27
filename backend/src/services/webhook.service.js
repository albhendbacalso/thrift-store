const Order = require('../models/Order');
const Product = require('../models/Product');
const WebhookEvent = require('../models/WebhookEvent');
const { getPaymentProvider } = require('../patterns/paymentProviderFactory');

async function handlePaymongoEvent(event) {
  const eventId = event?.data?.id;
  const type = event?.data?.attributes?.type;
  if (!eventId) return { ignored: true };

  // Idempotency: recording the ID first means a duplicate fails the unique index
  try {
    await WebhookEvent.create({ eventId, type });
  } catch (err) {
    if (err.code === 11000) return { duplicate: true };
    throw err;
  }

  try {
    if (type !== 'checkout_session.payment.paid') return { ignored: true, type };

    const sessionId = event.data.attributes.data?.id;
    if (!sessionId) return { ignored: true, reason: 'no session id' };
    const order = await Order.findOne({ providerCheckoutId: sessionId });
    if (!order) {
      console.error('Webhook for unknown checkout session', sessionId);
      return { orderNotFound: true };
    }
    if (order.status === 'paid') return { alreadyPaid: true };

    // Check the amount with PayMongo before trusting it
    const provider = getPaymentProvider('paymongo');
    const session = await provider.getCheckoutSession(sessionId);
    const payment = (session.attributes.payments || []).find((p) => p.attributes?.status === 'paid');
    const paidAmount = payment?.attributes?.amount;

    if (paidAmount !== order.totalCentavos) {
      console.error(`Amount mismatch on order ${order._id}: gateway ${paidAmount}, expected ${order.totalCentavos}`);
      await Order.updateOne({ _id: order._id, status: 'pending_payment' }, { status: 'review_required' });
      return { amountMismatch: true };
    }

    // Only one request can flip the status from pending_payment to paid
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending_payment' },
      { status: 'paid', paidAt: new Date() },
      { new: true }
    );
    if (!updated) return { alreadyPaid: true };

    await Product.updateMany(
      { _id: { $in: order.items.map((i) => i.product) }, status: { $ne: 'sold' } },
      { status: 'sold', heldBy: null, holdExpiresAt: null }
    );

    return { paid: true, orderId: String(order._id) };
  } catch (err) {
    // Remove the event record so PayMongo's retry can process it again
    await WebhookEvent.deleteOne({ eventId });
    throw err;
  }
}

module.exports = { handlePaymongoEvent };