/**
 * config/db.js
 *
 * PostgreSQL connection pool using the `pg` module.
 * All values are read from environment variables with sensible defaults for
 * local development. The pool is exported so every controller can query the
 * database with parameterized statements (never string interpolation).
 */

require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT, 10) || 5432,
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || 'postgres',
  database: process.env.PG_DATABASE || 'community_connect',
  // Connection pool sizing — safe defaults for a small backend.
  max: 20,           // max clients in the pool
  idleTimeoutMillis: 30000, // close idle clients after 30s
  connectionTimeoutMillis: 5000, // return error after 5s if cannot connect
});

// Log pool errors (does not crash the process).
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Run a parameterized query.
 * @param {string} text - SQL with $1, $2, ... placeholders
 * @param {any[]} params - query parameters
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    // Lightweight query logging in development.
    if (process.env.NODE_ENV === 'development') {
      console.log(`Executed query in ${duration}ms: ${text.substring(0, 120)}...`);
    }
    return result;
  } catch (err) {
    console.error('Database query error:', err.message);
    throw err;
  }
}

/**
 * Get a single pooled client (useful for transactions).
 * @returns {Promise<import('pg').PoolClient>}
 */
async function getClient() {
  return pool.connect();
}

/**
 * Gracefully close the pool (call on process shutdown / tests).
 * @returns {Promise<void>}
 */
async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  getClient,
  closePool,
};
