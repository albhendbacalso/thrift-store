
const { PaymentProvider } = require('./PaymentProvider');
const { AppError } = require('../utils/errors');
const { verifyPaymongoSignature } = require('../utils/paymongoSignature');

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

  // Returns the parsed event if the signature is valid, otherwise null
  verifyWebhook(rawBody, signatureHeader) {
    if (!Buffer.isBuffer(rawBody)) return null;
    const ok = verifyPaymongoSignature(rawBody, signatureHeader, process.env.PAYMONGO_WEBHOOK_SECRET);
    if (!ok) return null;
    return JSON.parse(rawBody.toString('utf8'));
  }

  // Re-fetch the session from PayMongo so we never trust the webhook body alone
    async getCheckoutSession(checkoutSessionId) {
    const key = (process.env.PAYMONGO_SECRET_KEY || '').trim();
    const auth = Buffer.from(`${key}:`).toString('base64');
    const res = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${checkoutSessionId}`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('PayMongo session fetch failed', res.status, body.slice(0, 300));
      throw new AppError(502, 'PAYMENT_PROVIDER_ERROR', 'Could not verify payment with the provider');
    }
    const json = await res.json();
    return json.data;
  }
}

module.exports = { PayMongoProvider };