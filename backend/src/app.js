const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(','),
  })
);
app.use(express.json({ limit: '100kb' }));

// Versioned, consistent success envelope
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' }, meta: {} });
});

// Consistent error envelope for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found', details: null },
    requestId: null,
  });
});

module.exports = app;