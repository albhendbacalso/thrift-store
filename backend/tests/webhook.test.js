const mongoose = require('mongoose');
const {
  connectTestDB,
  disconnectTestDB,
  clearDB,
  createUser,
  createProduct,
} = require('./helpers/db');
const { handlePaymongoEvent } = require('../src/services/webhook.service');

// Replace the PayMongo lookup so the test never calls the real API
jest.mock('../src/patterns/paymentProviderFactory', () => ({
  getPaymentProvider: () => ({
    getCheckoutSession: async () => ({
      attributes: {
        payments: [{ attributes: { status: 'paid', amount: 50000 } }],
      },
    }),
  }),
}));

beforeAll(connectTestDB, 30000);
afterAll(disconnectTestDB, 30000);
beforeEach(clearDB);

async function setupPendingOrder() {
  const buyer = await createUser('customer');
  const productId = await createProduct();
  const orderId = new mongoose.Types.ObjectId();
  const now = new Date();
  await mongoose.connection.db.collection('orders').insertOne({
    _id: orderId,
    userId: new mongoose.Types.ObjectId(buyer.id),
    idempotencyKey: 'test-key-12345',
    items: [
      {
        product: new mongoose.Types.ObjectId(productId),
        name: 'Test Shirt',
        unitPriceCentavos: 50000,
        source: 'asking',
      },
    ],
    shippingAddress: {
      fullName: 'Test Buyer',
      phone: '09171234567',
      addressLine: '123 Test Street',
      city: 'Manila',
      province: 'Metro Manila',
      postalCode: '1000',
    },
    subtotalCentavos: 50000,
    totalCentavos: 50000,
    status: 'pending_payment',
    paymentProvider: 'paymongo',
    providerCheckoutId: 'cs_test_123',
    createdAt: now,
    updatedAt: now,
  });
  return { orderId: String(orderId), productId };
}

function paidEvent(eventId) {
  return {
    data: {
      id: eventId,
      attributes: {
        type: 'checkout_session.payment.paid',
        data: { id: 'cs_test_123' },
      },
    },
  };
}

describe('Webhook duplicates', () => {
  test('the same event ID processed twice marks the order paid only once', async () => {
    const { orderId, productId } = await setupPendingOrder();

    const first = await handlePaymongoEvent(paidEvent('evt_test_1'));
    expect(first).toEqual({ paid: true, orderId });

    const second = await handlePaymongoEvent(paidEvent('evt_test_1'));
    expect(second).toEqual({ duplicate: true });

    const order = await mongoose.connection.db
      .collection('orders')
      .findOne({ _id: new mongoose.Types.ObjectId(orderId) });
    expect(order.status).toBe('paid');

    const product = await mongoose.connection.db
      .collection('products')
      .findOne({ _id: new mongoose.Types.ObjectId(productId) });
    expect(product.status).toBe('sold');
  });

  test('a new event for an already paid order is not processed again', async () => {
    await setupPendingOrder();

    await handlePaymongoEvent(paidEvent('evt_test_2'));
    const again = await handlePaymongoEvent(paidEvent('evt_test_3'));
    expect(again).toEqual({ alreadyProcessed: true, status: 'paid' });
  });
});