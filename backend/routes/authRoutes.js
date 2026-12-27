/**
 * routes/authRoutes.js
 *
 * Authentication routes:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   POST /api/auth/logout
 *   GET  /api/auth/me
 */

const express = require('express');
const router = express.Router();
const {
  authenticate,
  requiredAuth,
} = require('../middleware/auth');
const authController = require('../controllers/authController');

// Public
router.post('/register', authController.register);
router.post('/login', authController.login);

// Authenticated
router.post('/logout', authenticate, requiredAuth, authController.logout);
router.get('/me', authenticate, requiredAuth, authController.me);

module.exports = router;
