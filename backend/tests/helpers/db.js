const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: '/workspaces/thrift-store/backend/.env' });

// Tests use a separate Atlas database so real data in thrift_store is never touched.
const TEST_DB_NAME = 'thrift_store_test';

async function connectTestDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Check backend/.env');
  }
  await mongoose.connect(process.env.MONGODB_URI, { dbName: TEST_DB_NAME });
}

async function disconnectTestDB() {
  await mongoose.disconnect();
}

async function clearDB() {
  if (mongoose.connection.name !== TEST_DB_NAME) {
    throw new Error(`Refusing to clear database "${mongoose.connection.name}"`);
  }
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
}

function makeToken(userId, role) {
  return jwt.sign({ sub: String(userId), role }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });
}

async function createUser(role = 'customer') {
  const _id = new mongoose.Types.ObjectId();
  const now = new Date();
  await mongoose.connection.db.collection('users').insertOne({
    _id,
    name: 'Test User',
    email: `${_id}@example.com`,
    passwordHash: 'not-a-real-hash',
    role,
    createdAt: now,
    updatedAt: now,
  });
  return { id: String(_id), token: makeToken(_id, role) };
}

async function createProduct(overrides = {}) {
  const _id = new mongoose.Types.ObjectId();
  const now = new Date();
  await mongoose.connection.db.collection('products').insertOne({
    _id,
    name: 'Test Shirt',
    description: 'Test product',
    category: 'tops',
    size: 'M',
    condition: 'good',
    priceCentavos: 50000,
    imageUrls: [],
    measurements: {},
    status: 'available',
    holdExpiresAt: null,
    heldBy: null,
    soldOrderId: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
  return String(_id);
}

module.exports = {
  connectTestDB,
  disconnectTestDB,
  clearDB,
  makeToken,
  createUser,
  createProduct,
};