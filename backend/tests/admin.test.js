const request = require('supertest');
const app = require('../src/app');
const { connectTestDB, disconnectTestDB, clearDB, createUser } = require('./helpers/db');

beforeAll(connectTestDB, 30000);
afterAll(disconnectTestDB, 30000);
beforeEach(clearDB);

describe('Admin access control', () => {
  test('a request with no token gets 401 on an admin route', async () => {
    const res = await request(app).get('/api/v1/admin/offers');
    expect(res.status).toBe(401);
  });

  test('a customer gets 403 on an admin route', async () => {
    const customer = await createUser('customer');
    const res = await request(app)
      .get('/api/v1/admin/offers')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('an admin gets 200 on the admin offers list', async () => {
    const admin = await createUser('admin');
    const res = await request(app)
      .get('/api/v1/admin/offers')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});