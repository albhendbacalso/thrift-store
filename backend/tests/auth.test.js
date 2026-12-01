const request = require('supertest');
const app = require('../src/app');


describe('Auth guards', () => {
  test('GET /api/v1/cart without a token returns 401 UNAUTHENTICATED', async () => {
    const res = await request(app).get('/api/v1/cart');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('POST /api/v1/ai/discover without a token returns 401', async () => {
    const res = await request(app)
      .post('/api/v1/ai/discover')
      .send({ query: 'tops under 500' });

    expect(res.status).toBe(401);
  });

  test('a garbage token returns 401 INVALID_TOKEN', async () => {
    const res = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });
});