/**
 * middleware/auth.js
 *
 * JWT authentication + role-based access control for CommunityConnect.
 *
 * - authenticate(): verifies the Bearer JWT from the Authorization header
 *   (falls back to the httpOnly `token` cookie) and attaches `req.user`.
 *   When no token is present it attaches `req.user = undefined` instead of
 *   rejecting, so `optionalAuth` can gate on presence itself.
 *   requiredAuth() rejects 401 when there is no authenticated user.
 * - authorize(...roles): 403 unless the authenticated user holds one of the
 *   listed roles.
 * - requireOwnership(ownerIdGetter): 403 unless the authenticated user's id
 *   matches the owner id returned by `ownerIdGetter(req)` (for admin-owned
 *   resources this is checked inside the controller via joins instead).
 * - clearAuthCookie(): helper to clear the httpOnly cookie on logout.
 */

require('dotenv').config();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set — check your .env file');
}

const COOKIE_NAME = 'token';

/**
 * Verify a JWT and return the decoded payload, or null on failure.
 * @param {string} token
 * @returns {object|null}
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (_err) {
    return null;
  }
}

/**
 * Extract the token from the Authorization header or httpOnly cookie.
 * @param {import('express').Request} req
 * @returns {string|null}
 */
function getTokenFromRequest(req) {
  // Authorization: Bearer <token>
  const authHeader = req.headers.authorization || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    return bearerMatch[1];
  }
  // Fallback to httpOnly cookie.
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  return null;
}

/**
 * Middleware: authenticate (optional). Attaches req.user when a valid token
 * is present, otherwise leaves req.user undefined. Never throws.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function authenticate(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) {
    req.user = undefined;
    return next();
  }

  const payload = verifyToken(token);
  if (!payload) {
    req.user = undefined;
    return next();
  }

  req.user = {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
  };
  next();
}

/**
 * Middleware: requiredAuth. Rejects 401 when the user is not authenticated.
 */
function requiredAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid token.',
        details: null,
      },
    });
  }
  next();
}

/**
 * Middleware: authorize(...roles). Rejects 403 unless the user holds one of
 * the listed roles. Must run after requiredAuth.
 * @param {...string} roles
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid token.',
          details: null,
        },
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `${req.user.role} role required.`,
          details: { required: roles, current: req.user.role },
        },
      });
    }
    next();
  };
}

/**
 * Middleware: requireOwnership. Rejects 403 unless the authenticated user's
 * id equals the id returned by ownerIdGetter(req).
 * @param {(req: import('express').Request) => string} ownerIdGetter
 */
function requireOwnership(ownerIdGetter) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid token.',
          details: null,
        },
      });
    }
    const ownerId = ownerIdGetter(req);
    if (ownerId && ownerId !== req.user.id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Not the owning resource owner.',
          details: null,
        },
      });
    }
    next();
  };
}

/**
 * Sign a JWT for a user. Expires in 24 hours by default.
 * @param {object} user
 * @returns {string}
 */
function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

/**
 * Set the httpOnly auth cookie on the response.
 * @param {import('express').Response} res
 * @param {string} token
 */
function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/',
  });
}

/**
 * Clear the httpOnly auth cookie.
 * @param {import('express').Response} res
 */
function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax',
    path: '/',
  });
}

module.exports = {
  authenticate,
  requiredAuth,
  authorize,
  requireOwnership,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  verifyToken,
  COOKIE_NAME,
};
