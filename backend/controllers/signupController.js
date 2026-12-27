/**
 * controllers/signupController.js
 *
 * Handlers for volunteer signups:
 *   POST  /api/signups                 — volunteer signs up for an opportunity
 *   GET   /api/signups/my              — volunteer lists their own signups
 *   DELETE /api/signups/:id            — volunteer cancels their own signup
 *   GET   /api/signups/opportunity/:id — nonprofit_admin lists signups for their opportunity
 *
 * Business rules enforced here (in addition to DB constraints):
 *   - A volunteer may sign up for a given opportunity only once.
 *   - The opportunity must exist, be active, and not be at capacity.
 *   - Nonprofit admins may only view signups for opportunities they own.
 */

const { pool } = require('../config/db');
const { validate } = require('../middleware/validate');
const { body, param } = require('express-validator');

const SELECT_SIGNUP_FIELDS = `
  id, opportunity_id, volunteer_id, status, signed_up_at
`;

function mapSignupRow(row) {
  return {
    id: row.id,
    opportunity_id: row.opportunity_id,
    volunteer_id: row.volunteer_id,
    status: row.status,
    signed_up_at: row.signed_up_at,
  };
}

/* ------------------------------------------------------------------ */
/* Validation schemas                                                 */
/* ------------------------------------------------------------------ */

const signupCreateValidation = [
  body('opportunity_id')
    .trim()
    .notEmpty()
    .withMessage('Opportunity ID is required.')
    .isUUID()
    .withMessage('A valid opportunity ID is required.'),
];

const signupIdValidation = [
  param('id').isUUID().withMessage('A valid signup ID is required.'),
];

const opportunityIdParamValidation = [
  param('id').isUUID().withMessage('A valid opportunity ID is required.'),
];

/* ------------------------------------------------------------------ */
/* Handlers                                                           */
/* ------------------------------------------------------------------ */

/**
 * POST /api/signups  — volunteer only
 */
async function createSignup(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { opportunity_id } = req.body;
    const volunteerId = req.user.id;

    // 1. Opportunity must exist.
    const opportunity = await client.query(
      `SELECT id, nonprofit_id, max_volunteers, is_active
       FROM opportunities WHERE id = $1`,
      [opportunity_id]
    );
    if (opportunity.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: { code: 'OPPORTUNITY_NOT_FOUND', message: 'Opportunity not found.', details: null },
      });
    }

    const opp = opportunity.rows[0];

    // 2. Opportunity must be active.
    if (!opp.is_active) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: { code: 'OPPORTUNITY_INACTIVE', message: 'Opportunity is not active.', details: null },
      });
    }

    // 3. Volunteer may not already be signed up (unique constraint guard too).
    const existing = await client.query(
      'SELECT id FROM signups WHERE opportunity_id = $1 AND volunteer_id = $2',
      [opportunity_id, volunteerId]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: { code: 'ALREADY_SIGNED_UP', message: 'Already signed up for this opportunity.', details: null },
      });
    }

    // 4. Opportunity must not be at capacity.
    const countResult = await client.query(
      `SELECT COUNT(*) AS cnt FROM signups
       WHERE opportunity_id = $1 AND status IN ('pending','confirmed')`,
      [opportunity_id]
    );
    const currentCount = parseInt(countResult.rows[0].cnt, 10);
    if (currentCount >= opp.max_volunteers) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: { code: 'OPPORTUNITY_FULL', message: 'Opportunity is at capacity.', details: null },
      });
    }

    // 5. Insert the signup.
    const insert = await client.query(
      `INSERT INTO signups (opportunity_id, volunteer_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING ${SELECT_SIGNUP_FIELDS}`,
      [opportunity_id, volunteerId]
    );

    await client.query('COMMIT');

    return res.status(201).json({ signup: mapSignupRow(insert.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    // Unique-violation guard for race conditions.
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'ALREADY_SIGNED_UP', message: 'Already signed up for this opportunity.', details: null },
      });
    }
    console.error('Create signup error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  } finally {
    client.release();
  }
}

/**
 * GET /api/signups/my  — volunteer only, own signups
 */
async function listMySignups(req, res) {
  try {
    const volunteerId = req.user.id;
    const result = await pool.query(
      `SELECT ${SELECT_SIGNUP_FIELDS} FROM signups
       WHERE volunteer_id = $1
       ORDER BY signed_up_at DESC`,
      [volunteerId]
    );
    return res.status(200).json({ signups: result.rows.map(mapSignupRow) });
  } catch (err) {
    console.error('List my signups error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * DELETE /api/signups/:id  — volunteer only, own signup
 */
async function cancelSignup(req, res) {
  try {
    const { id } = req.params;
    const volunteerId = req.user.id;

    // Ensure the signup exists and belongs to this volunteer.
    const existing = await pool.query(
      'SELECT id, volunteer_id FROM signups WHERE id = $1',
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'SIGNUP_NOT_FOUND', message: 'Signup not found.', details: null },
      });
    }
    if (existing.rows[0].volunteer_id !== volunteerId) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Not the volunteer\'s own signup.', details: null },
      });
    }

    await pool.query('DELETE FROM signups WHERE id = $1', [id]);

    return res.status(200).json({ message: 'Signup cancelled successfully.' });
  } catch (err) {
    console.error('Cancel signup error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * GET /api/signups/opportunity/:id  — nonprofit_admin only, own opportunity
 */
async function listSignupsForOpportunity(req, res) {
  try {
    const { id: opportunityId } = req.params;
    const adminId = req.user.id;

    // Verify the opportunity exists and belongs to one of this admin's nonprofits.
    const ownership = await pool.query(
      `SELECT o.id FROM opportunities o
       JOIN nonprofits n ON n.id = o.nonprofit_id
       WHERE o.id = $1 AND n.user_id = $2`,
      [opportunityId, adminId]
    );
    if (ownership.rows.length === 0) {
      const exists = await pool.query('SELECT id FROM opportunities WHERE id = $1', [opportunityId]);
      if (exists.rows.length === 0) {
        return res.status(404).json({
          error: { code: 'OPPORTUNITY_NOT_FOUND', message: 'Opportunity not found.', details: null },
        });
      }
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Not an admin of this opportunity\'s nonprofit.', details: null },
      });
    }

    const result = await pool.query(
      `SELECT ${SELECT_SIGNUP_FIELDS} FROM signups
       WHERE opportunity_id = $1
       ORDER BY signed_up_at DESC`,
      [opportunityId]
    );

    return res.status(200).json({ signups: result.rows.map(mapSignupRow) });
  } catch (err) {
    console.error('List signups for opportunity error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

module.exports = {
  createSignup: [validate(...signupCreateValidation), createSignup],
  listMySignups,
  cancelSignup: [validate(...signupIdValidation), cancelSignup],
  listSignupsForOpportunity: [validate(...opportunityIdParamValidation), listSignupsForOpportunity],
};
