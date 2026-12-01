const request = require('supertest');
const app = require('../src/app');
const {
  connectTestDB,
  disconnectTestDB,
  clearDB,
  createUser,
  createProduct,
} = require('./helpers/db');

beforeAll(connectTestDB, 120000);
afterAll(disconnectTestDB, 120000);
beforeEach(clearDB);

describe('Offer minimum', () => {
  test('an offer far below asking returns 422 OFFER_BELOW_MINIMUM', async () => {
    const productId = await createProduct({ priceCentavos: 100000 });
    const buyer = await createUser();

    const res = await request(app)
      .post(`/api/v1/products/${productId}/offers`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ amountCentavos: 50000 });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('OFFER_BELOW_MINIMUM');
  });

  test('an offer above the minimum is accepted with 201', async () => {
    const productId = await createProduct({ priceCentavos: 100000 });
    const buyer = await createUser();

    const res = await request(app)
      .post(`/api/v1/products/${productId}/offers`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ amountCentavos: 80000 });

    expect(res.status).toBe(201);
  });
});