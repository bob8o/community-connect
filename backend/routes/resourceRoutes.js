/**
 * routes/resourceRoutes.js
 *
 * Resource routes:
 *   GET    /api/resources         — public list
 *   GET    /api/resources/:id     — public single
 *   POST   /api/resources         — nonprofit_admin only
 *   PUT    /api/resources/:id     — nonprofit_admin only
 */

const express = require('express');
const router = express.Router();
const {
  authenticate,
  requiredAuth,
  authorize,
} = require('../middleware/auth');
const resourceController = require('../controllers/resourceController');

// Public
router.get('/', resourceController.listResources);
router.get('/:id', resourceController.getResource);

// Nonprofit admin only
router.post(
  '/',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  resourceController.createResource
);

router.put(
  '/:id',
  authenticate,
  requiredAuth,
  authorize('nonprofit_admin'),
  resourceController.updateResource
);

module.exports = router;
