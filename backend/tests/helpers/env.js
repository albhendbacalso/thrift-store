process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret';
process.env.PAYMONGO_WEBHOOK_SECRET = 'test-only-webhook-secret';
process.env.FRONTEND_ORIGIN = 'http://localhost:5173';
// Use MongoDB 8.0 for tests to match Atlas and the current driver.
process.env.MONGOMS_VERSION = '8.0.4';