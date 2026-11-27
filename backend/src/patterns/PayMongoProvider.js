const { PaymentProvider } = require('./PaymentProvider');
const { AppError } = require('../utils/errors');

const API_BASE = 'https://api.paymongo.com/v1';

class PayMongoProvider extends PaymentProvider {
  constructor() {
    super('paymongo');
  }

  authHeader() {
    const key = process.env.PAYMONGO_SECRET_KEY;
    if (!key) throw new Error('PAYMONGO_SECRET_KEY is not set');
    return 'Basic ' + Buffer.from(`${key}:`).toString('base64');
  }

  async createCheckout({ orderId, lineItems, successUrl, cancelUrl }) {
    const body = {
      data: {
        attributes: {
          line_items: lineItems.map((item) => ({
            currency: 'PHP',
            amount: item.amountCentavos,
            name: item.name.slice(0, 120),
            quantity: 1,
          })),
          payment_method_types: ['card', 'gcash'],
          success_url: successUrl,
          cancel_url: cancelUrl,
          reference_number: orderId,
        },
      },
    };

    const res = await fetch(`${API_BASE}/checkout_sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: this.authHeader() },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.data) {
      console.error('PayMongo checkout failed:', res.status, JSON.stringify(json));
      throw new AppError(502, 'PAYMENT_PROVIDER_ERROR', 'Payment provider could not create a checkout session');
    }

    return {
      checkoutId: json.data.id,
      checkoutUrl: json.data.attributes.checkout_url,
    };
  }

  verifyWebhook() {
    // Completed in the webhook step
    throw new AppError(501, 'NOT_IMPLEMENTED', 'Webhook verification is not implemented yet');
  }
}

module.exports = { PayMongoProvider };