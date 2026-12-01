const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const crypto = require('crypto');
const routes = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');


const app = express();


app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN, credentials: true }));


// Webhooks must come before express.json so the raw body is kept for signature checks.
app.use('/api/v1/webhooks', require('./routes/webhook.routes'));


app.use('/api/v1/admin/products', express.json({ limit: '3mb' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api-docs', require('./config/swagger'));


app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' }, meta: {} });
});


app.use('/api/v1', routes);


// Consistent error envelope for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found', details: null },
    requestId: crypto.randomUUID(),
  });
});


app.use(errorHandler);


module.exports = app;