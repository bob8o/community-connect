/**
 * routes/opportunityRoutes.js
 *
 * Opportunity routes:
 *   GET    /api/opportunities             — public list (?nonprofit_id=)
 *   GET    /api/opportunities/:id         — public single
 *   POST   /api/opportunities             — nonprofit_admin only (own nonprofit)
 *   PUT    /api/opportunities/:id         — nonprofit_admin only (own nonprofit)
 *   DELETE /api/opportunities/:id         — nonprofit_admin only (own nonprofit)
 */

const express = require('express');
const router = express.Router();
const {
  authenticate,
  requiredAuth,
  authorize,
} = require('../middleware/auth');
const opportunityController = require('../controllers/opportunityController');

// Public
router.get('/', opportunityController.listOpportunities);
router.get('/:id', opportunityController.getOpportunity);

// Nonprofit admin only
router.post(
  '/',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  opportunityController.createOpportunity
);

router.put(
  '/:id',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  opportunityController.updateOpportunity
);

router.delete(
  '/:id',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  opportunityController.deleteOpportunity
);

module.exports = router;
