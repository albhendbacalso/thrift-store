const request = require('supertest');
const app = require('../src/app');


describe('Health check and error envelopes', () => {
  test('GET /api/v1/health returns ok in the success envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok' }, meta: {} });
  });

  test('unknown route returns a 404 error envelope with a real requestId', async () => {
    const res = await request(app).get('/api/v1/nope');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(typeof res.body.requestId).toBe('string');
    expect(res.body.requestId).not.toBeNull();
  });
});


describe('Webhook signature verification', () => {
  test('unsigned webhook is rejected with 401 INVALID_SIGNATURE', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/paymongo')
      .set('Content-Type', 'application/json')
      .send('{}');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_SIGNATURE');
  });
});