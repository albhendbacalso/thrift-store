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

describe('Cart holds', () => {
  test('a second shopper gets 409 ITEM_ON_HOLD after the first shopper holds the item', async () => {
    const productId = await createProduct();
    const alice = await createUser();
    const bob = await createUser();

    const first = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ productId });
    expect(first.status).toBeLessThan(300);

    const second = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ productId });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ITEM_ON_HOLD');
  });

  test('the cart returns holdExpiresAt for a held item', async () => {
    const productId = await createProduct();
    const alice = await createUser();

    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ productId });

    const cart = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${alice.token}`);

    expect(cart.status).toBe(200);
    expect(cart.body.data.items).toHaveLength(1);
    expect(cart.body.data.items[0].holdExpiresAt).toBeTruthy();
  });
});