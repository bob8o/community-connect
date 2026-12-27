/**
 * server.js — CommunityConnect backend entry point.
 *
 * - Loads env vars
 * - Sets up Express with CORS, JSON parsing, cookie parsing
 * - Mounts all API routes under /api
 * - Installs a consistent JSON error handler
 * - Exports `app` for testing (supertest) AND starts the server when run
 *   directly (`node server.js`).
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Route modules
const authRoutes = require('./routes/authRoutes');
const nonprofitRoutes = require('./routes/nonprofitRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const signupRoutes = require('./routes/signupRoutes');
const resourceRoutes = require('./routes/resourceRoutes');

// Build the app
const app = express();

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Parse CORS_ORIGINS into an array. Defaults allow local development.
const defaultOrigins = ['http://localhost:3000', 'http://localhost:5173'];
const envOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
  : [];
const allowedOrigins = envOrigins.length ? envOrigins : defaultOrigins;

/* ------------------------------------------------------------------ */
/* Middleware                                                         */
/* ------------------------------------------------------------------ */

// CORS — credentials enabled so the httpOnly auth cookie works cross-origin.
// In production, restrict CORS_ORIGINS to your Vercel frontend domain.
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow non-browser clients (curl, Postman, supertest) with no origin.
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Not allowed by CORS: ${origin}`), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON bodies and cookies.
app.use(express.json());
app.use(cookieParser());

/* ------------------------------------------------------------------ */
/* Health check                                                       */
/* ------------------------------------------------------------------ */

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'community-connect-backend' });
});

/* ------------------------------------------------------------------ */
/* API routes                                                         */
/* ------------------------------------------------------------------ */

app.use('/api/auth', authRoutes);
app.use('/api/nonprofits', nonprofitRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/signups', signupRoutes);
app.use('/api/resources', resourceRoutes);

/* ------------------------------------------------------------------ */
/* 404 handler                                                        */
/* ------------------------------------------------------------------ */

app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found.',
      details: null,
    },
  });
});

/* ------------------------------------------------------------------ */
/* Global error handler                                               */
/* ------------------------------------------------------------------ */
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);

  // CORS error from the cors middleware.
  if (err.message && err.message.startsWith('Not allowed by CORS')) {
    return res.status(403).json({
      error: {
        code: 'CORS_ERROR',
        message: 'Not allowed by CORS.',
        details: null,
      },
    });
  }

  return res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: 'Internal server error.',
      details: NODE_ENV === 'development' ? { stack: err.stack } : null,
    },
  });
});

/* ------------------------------------------------------------------ */
/* Start server (only when run directly, not when imported for tests) */
/* ------------------------------------------------------------------ */

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CommunityConnect backend listening on port ${PORT} (${NODE_ENV})`);
  });
}

module.exports = app;
