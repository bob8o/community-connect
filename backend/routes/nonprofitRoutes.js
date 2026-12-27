/**
 * routes/nonprofitRoutes.js
 *
 * Nonprofit routes:
 *   GET    /api/nonprofits                — public list
 *   GET    /api/nonprofits/:id            — public single
 *   POST   /api/nonprofits                — nonprofit_admin only (own account)
 *   PUT    /api/nonprofits/:id            — nonprofit_admin only (must own)
 */

const express = require('express');
const router = express.Router();
const {
  authenticate,
  requiredAuth,
  authorize,
} = require('../middleware/auth');
const nonprofitController = require('../controllers/nonprofitController');

// Public
router.get('/', nonprofitController.listNonprofits);
router.get('/:id', nonprofitController.getNonprofit);

// Nonprofit admin only
router.post(
  '/',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  nonprofitController.createNonprofit
);

router.put(
  '/:id',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  nonprofitController.updateNonprofit
);

module.exports = router;
