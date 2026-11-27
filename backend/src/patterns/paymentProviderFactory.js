const { PayMongoProvider } = require('./PayMongoProvider');

const registry = { paymongo: PayMongoProvider };
const instances = new Map();

function getPaymentProvider(name = process.env.PAYMENT_PROVIDER || 'paymongo') {
  const ProviderClass = registry[name];
  if (!ProviderClass) throw new Error(`Unknown payment provider: ${name}`);
  if (!instances.has(name)) instances.set(name, new ProviderClass());
  return instances.get(name);
}

module.exports = { getPaymentProvider };