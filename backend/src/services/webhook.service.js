const Order = require('../models/Order');
const Product = require('../models/Product');
const WebhookEvent = require('../models/WebhookEvent');
const { getPaymentProvider } = require('../patterns/paymentProviderFactory');

async function handlePaymongoEvent(event) {
  const eventId = event?.data?.id;
  const type = event?.data?.attributes?.type;
  if (!eventId) return { ignored: true };

  // Recording the event ID first: a duplicate fails the unique index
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
    if (order.status !== 'pending_payment') {
      return { alreadyProcessed: true, status: order.status };
    }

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

    // Sell each item only if this buyer still holds it, nobody holds it, or this order already sold it
    const unavailable = [];
    for (const item of order.items) {
      const res = await Product.updateOne(
        {
          _id: item.product,
          $or: [
            { heldBy: order.userId },
            { status: 'available' },
            { soldOrderId: order._id },
          ],
        },
        { status: 'sold', soldOrderId: order._id, heldBy: null, holdExpiresAt: null }
      );
      if (res.matchedCount === 0) unavailable.push(String(item.product));
    }

    if (unavailable.length > 0) {
      console.error(`Order ${order._id} was paid but items are no longer available: ${unavailable.join(', ')}`);
      await Order.updateOne(
        { _id: order._id, status: 'pending_payment' },
        { status: 'review_required', paidAt: new Date() }
      );
      return { conflict: true, unavailable };
    }

    // Only one request can flip the status from pending_payment to paid
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending_payment' },
      { status: 'paid', paidAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!updated) return { alreadyProcessed: true };

    return { paid: true, orderId: String(order._id) };
  } catch (err) {
    // Remove the event record so PayMongo's retry can process it again
    await WebhookEvent.deleteOne({ eventId });
    throw err;
  }
}

module.exports = { handlePaymongoEvent };