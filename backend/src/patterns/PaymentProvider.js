class PaymentProvider {
  constructor(name) {
    if (new.target === PaymentProvider) {
      throw new Error('PaymentProvider is abstract and cannot be instantiated directly');
    }
    this.name = name;
  }

  // Abstract: must return { checkoutId, checkoutUrl }
  async createCheckout(/* input */) {
    throw new Error(`${this.constructor.name} must implement createCheckout()`);
  }

  // Abstract: must return a verified event, or throw
  verifyWebhook(/* rawBody, headers */) {
    throw new Error(`${this.constructor.name} must implement verifyWebhook()`);
  }
}

module.exports = { PaymentProvider };