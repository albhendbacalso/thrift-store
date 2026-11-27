const { getPaymentProvider } = require('../patterns/paymentProviderFactory');
const { handlePaymongoEvent } = require('../services/webhook.service');
const { AppError } = require('../utils/errors');

async function paymongo(req, res, next) {
  try {
    const provider = getPaymentProvider('paymongo');
    const event = provider.verifyWebhook(req.body, req.get('Paymongo-Signature'));
    if (!event) {
      throw new AppError(401, 'INVALID_SIGNATURE', 'Invalid webhook signature');
    }

    const result = await handlePaymongoEvent(event);
    console.log('PayMongo webhook result:', result);
    res.status(200).json({ success: true, data: { received: true }, meta: {} });
  } catch (err) {
    next(err);
  }
}

module.exports = { paymongo };