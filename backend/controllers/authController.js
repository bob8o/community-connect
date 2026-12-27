/**
 * controllers/authController.js
 *
 * Authentication handlers: register, login, logout, me.
 * All password hashing uses bcryptjs; sessions are stateless JWTs (24h expiry)
 * returned in the body and set as an httpOnly cookie.
 */

const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');

const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

/* ------------------------------------------------------------------ */
/* Validation schemas                                                 */
/* ------------------------------------------------------------------ */

const registerValidation = [
  body('email')
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage('A valid email is required.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
  body('role')
    .isIn(['volunteer', 'nonprofit_admin'])
    .withMessage("Role must be 'volunteer' or 'nonprofit_admin'."),
  body('first_name')
    .trim()
    .notEmpty()
    .withMessage('First name is required.')
    .isLength({ max: 100 })
    .withMessage('First name must be at most 100 characters.'),
  body('last_name')
    .trim()
    .notEmpty()
    .withMessage('Last name is required.')
    .isLength({ max: 100 })
    .withMessage('Last name must be at most 100 characters.'),
  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone must be at most 30 characters.'),
];

const loginValidation = [
  body('email')
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage('A valid email is required.'),
  body('password')
    .notEmpty()
    .withMessage('Password is required.'),
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const SELECT_USER_FIELDS = `
  id, email, role, first_name, last_name, phone, created_at
`;

function mapUserRow(row) {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    first_name: row.first_name,
    last_name: row.last_name,
    phone: row.phone ?? null,
    created_at: row.created_at,
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  const client = await pool.connect();
  try {
    const {
      email,
      password,
      role,
      first_name,
      last_name,
      phone,
    } = req.body;

    // Begin a transaction so the user + (optionally) nonprofit are atomic.
    await client.query('BEGIN');

    // Check for existing email.
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: {
          code: 'EMAIL_EXISTS',
          message: 'Email already registered.',
          details: { email },
        },
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${SELECT_USER_FIELDS}`,
      [email, passwordHash, role, first_name, last_name, phone]
    );
    const user = mapUserRow(userResult.rows[0]);

    await client.query('COMMIT');

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      user,
      token,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Register error:', err.message);
    // Unique-violation guard (race condition on email).
    if (err.code === '23505') {
      return res.status(400).json({
        error: {
          code: 'EMAIL_EXISTS',
          message: 'Email already registered.',
          details: null,
        },
      });
    }
    return res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: 'Internal server error.',
        details: null,
      },
    });
  } finally {
    client.release();
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  const { email, password } = req.body;

  try {
    // Select password_hash for comparison; it is stripped from the returned user.
    const result = await pool.query(
      `SELECT ${SELECT_USER_FIELDS}, password_hash FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          details: null,
        },
      });
    }

    const row = result.rows[0];
    const user = mapUserRow(row);

    const passwordMatch = await bcrypt.compare(password, row.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          details: null,
        },
      });
    }

    // Remove the password hash from the returned user object.
    const { password_hash: _pw, ...userWithoutPassword } = user;

    const token = signToken(userWithoutPassword);
    setAuthCookie(res, token);

    return res.status(200).json({
      user: userWithoutPassword,
      token,
    });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: 'Internal server error.',
        details: null,
      },
    });
  }
}

/**
 * POST /api/auth/logout
 */
function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out successfully.' });
}

/**
 * GET /api/auth/me
 */
async function me(req, res) {
  try {
    // req.user is populated by the authenticate + requiredAuth middleware.
    const result = await pool.query(
      `SELECT ${SELECT_USER_FIELDS} FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found.',
          details: null,
        },
      });
    }

    return res.status(200).json({ user: mapUserRow(result.rows[0]) });
  } catch (err) {
    console.error('Me error:', err.message);
    return res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: 'Internal server error.',
        details: null,
      },
    });
  }
}

module.exports = {
  register: [validate(...registerValidation), register],
  login: [validate(...loginValidation), login],
  logout,
  me,
};
