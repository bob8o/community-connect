/**
 * routes/signupRoutes.js
 *
 * Signup routes:
 *   POST  /api/signups                       — volunteer only
 *   GET   /api/signups/my                    — volunteer only (own signups)
 *   DELETE /api/signups/:id                  — volunteer only (own signup)
 *   GET   /api/signups/opportunity/:id       — nonprofit_admin only (own opportunity)
 */

const express = require('express');
const router = express.Router();
const {
  authenticate,
  requiredAuth,
  authorize,
} = require('../middleware/auth');
const signupController = require('../controllers/signupController');

// Volunteer only
router.post(
  '/',
  authenticate,
  requiredAuth,
  authorize('volunteer'),
  signupController.createSignup
);

router.get(
  '/my',
  authenticate,
  requiredAuth,
  authorize('volunteer'),
  signupController.listMySignups
);

router.delete(
  '/:id',
  authenticate,
  requiredAuth,
  authorize('volunteer'),
  signupController.cancelSignup
);

// Nonprofit admin only — signups for their own opportunities
router.get(
  '/opportunity/:id',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  signupController.listSignupsForOpportunity
);

module.exports = router;
