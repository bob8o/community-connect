/**
 * controllers/opportunityController.js
 *
 * CRUD handlers for volunteer opportunities. Nonprofit admins may only create,
 * update, or delete opportunities belonging to one of their own nonprofits.
 * Opportunities are public for listing and reading.
 */

const { pool } = require('../config/db');
const { validate } = require('../middleware/validate');
const { body, param } = require('express-validator');

const SELECT_OPPORTUNITY_FIELDS = `
  id, nonprofit_id, title, description, location, event_date,
  start_time, end_time, roles_needed, max_volunteers, is_active,
  created_at, updated_at
`;

function mapOpportunityRow(row) {
  return {
    id: row.id,
    nonprofit_id: row.nonprofit_id,
    title: row.title,
    description: row.description,
    location: row.location ?? null,
    event_date: row.event_date,
    start_time: row.start_time,
    end_time: row.end_time,
    roles_needed: Array.isArray(row.roles_needed) ? row.roles_needed : [],
    max_volunteers: row.max_volunteers,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/* ------------------------------------------------------------------ */
/* Validation schemas                                                 */
/* ------------------------------------------------------------------ */

const opportunityCreateValidation = [
  body('nonprofit_id')
    .optional({ checkFalsy: true })
    .trim()
    .isUUID()
    .withMessage('A valid nonprofit ID is required.'),
  body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 255 }).withMessage('Title must be at most 255 characters.'),
  body('description').trim().notEmpty().withMessage('Description is required.'),
  body('location').optional({ checkFalsy: true }).trim().isLength({ max: 255 }).withMessage('Location must be at most 255 characters.'),
  body('event_date')
    .trim()
    .notEmpty()
    .withMessage('Event date is required.')
    .isISO8601({ strict: true })
    .withMessage('Event date must be a valid date (YYYY-MM-DD).'),
  body('start_time')
    .trim()
    .notEmpty()
    .withMessage('Start time is required.')
    .matches(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/)
    .withMessage('Start time must be HH:MM:SS.'),
  body('end_time')
    .trim()
    .notEmpty()
    .withMessage('End time is required.')
    .matches(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/)
    .withMessage('End time must be HH:MM:SS.'),
  body('roles_needed')
    .optional({ checkFalsy: true })
    .isArray({ min: 0 })
    .withMessage('Roles needed must be an array.')
    .custom((arr) => arr.every((r) => typeof r === 'string'))
    .withMessage('Each role must be a string.'),
  body('max_volunteers')
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('Max volunteers must be an integer >= 1.'),
  body('is_active')
    .optional({ checkFalsy: true })
    .isBoolean()
    .withMessage('is_active must be a boolean.'),
];

const opportunityUpdateValidation = [
  param('id').isUUID().withMessage('A valid opportunity ID is required.'),
  body('title').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Title cannot be empty.').isLength({ max: 255 }),
  body('description').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Description cannot be empty.'),
  body('location').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('event_date').optional({ checkFalsy: true }).trim().isISO8601({ strict: true }).withMessage('Event date must be YYYY-MM-DD.'),
  body('start_time').optional({ checkFalsy: true }).trim().matches(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/).withMessage('Start time must be HH:MM:SS.'),
  body('end_time').optional({ checkFalsy: true }).trim().matches(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/).withMessage('End time must be HH:MM:SS.'),
  body('roles_needed').optional({ checkFalsy: true }).isArray().custom((arr) => arr.every((r) => typeof r === 'string')).withMessage('Each role must be a string.'),
  body('max_volunteers').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Max volunteers must be an integer >= 1.'),
  body('is_active').optional({ checkFalsy: true }).isBoolean().withMessage('is_active must be a boolean.'),
];

const opportunityIdValidation = [
  param('id').isUUID().withMessage('A valid opportunity ID is required.'),
];

/* ------------------------------------------------------------------ */
/* Handlers                                                           */
/* ------------------------------------------------------------------ */

/**
 * GET /api/opportunities  — public list, optional ?nonprofit_id=
 */
async function listOpportunities(req, res) {
  try {
    const { nonprofit_id } = req.query;

    let queryText = `
      SELECT ${SELECT_OPPORTUNITY_FIELDS} FROM opportunities
    `;
    const values = [];
    const conditions = [];

    if (nonprofit_id) {
      values.push(nonprofit_id);
      conditions.push(`nonprofit_id = $${values.length}`);
    }

    if (conditions.length) {
      queryText += ` WHERE ${conditions.join(' AND ')}`;
    }

    queryText += ` ORDER BY event_date ASC, start_time ASC`;

    const result = await pool.query(queryText, values);
    const opportunities = result.rows.map(mapOpportunityRow);
    return res.status(200).json({ opportunities, count: opportunities.length });
  } catch (err) {
    console.error('List opportunities error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * GET /api/opportunities/:id  — public single
 */
async function getOpportunity(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT ${SELECT_OPPORTUNITY_FIELDS} FROM opportunities WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'OPPORTUNITY_NOT_FOUND', message: 'Opportunity not found.', details: null },
      });
    }
    return res.status(200).json({ opportunity: mapOpportunityRow(result.rows[0]) });
  } catch (err) {
    console.error('Get opportunity error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * POST /api/opportunities  — nonprofit_admin only, nonprofit must be owned
 */
async function createOpportunity(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      nonprofit_id,
      title, description, location, event_date, start_time, end_time,
      roles_needed, max_volunteers, is_active,
    } = req.body;

    const userId = req.user.id;

    // Verify the nonprofit exists AND belongs to this admin.
    const nonprofitCheck = await client.query(
      'SELECT id FROM nonprofits WHERE id = $1 AND user_id = $2',
      [nonprofit_id, userId]
    );
    if (nonprofitCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: {
          code: 'NONPROFIT_NOT_FOUND',
          message: 'Nonprofit not found or not owned by the authenticated admin.',
          details: null,
        },
      });
    }

    const result = await client.query(
      `INSERT INTO opportunities
        (nonprofit_id, title, description, location, event_date, start_time,
         end_time, roles_needed, max_volunteers, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING ${SELECT_OPPORTUNITY_FIELDS}`,
      [
        nonprofit_id, title, description, location, event_date, start_time,
        end_time, roles_needed, max_volunteers ?? 1, is_active !== undefined ? is_active : true,
      ]
    );

    await client.query('COMMIT');

    return res.status(201).json({ opportunity: mapOpportunityRow(result.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Create opportunity error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  } finally {
    client.release();
  }
}

/**
 * PUT /api/opportunities/:id  — nonprofit_admin only, must own via nonprofit
 */
async function updateOpportunity(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Verify ownership through the nonprofit join.
    const ownership = await pool.query(
      `SELECT o.id FROM opportunities o
       JOIN nonprofits n ON n.id = o.nonprofit_id
       WHERE o.id = $1 AND n.user_id = $2`,
      [id, userId]
    );
    if (ownership.rows.length === 0) {
      // Distinguish 404 (not found) vs 403 (not owned).
      const exists = await pool.query('SELECT id FROM opportunities WHERE id = $1', [id]);
      if (exists.rows.length === 0) {
        return res.status(404).json({
          error: { code: 'OPPORTUNITY_NOT_FOUND', message: 'Opportunity not found.', details: null },
        });
      }
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Not the owning nonprofit admin.', details: null },
      });
    }

    const {
      title, description, location, event_date, start_time, end_time,
      roles_needed, max_volunteers, is_active,
    } = req.body;

    const updates = [];
    const values = [];
    let idx = 1;

    const fields = {
      title, description, location, event_date, start_time, end_time,
      roles_needed, max_volunteers, is_active,
    };

    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) {
        updates.push(`${key} = $${idx++}`);
        values.push(val);
      }
    }

    if (updates.length === 0) {
      const current = await pool.query(
        `SELECT ${SELECT_OPPORTUNITY_FIELDS} FROM opportunities WHERE id = $1`,
        [id]
      );
      return res.status(200).json({ opportunity: mapOpportunityRow(current.rows[0]) });
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE opportunities SET ${updates.join(', ')} WHERE id = $${idx}
       RETURNING ${SELECT_OPPORTUNITY_FIELDS}`,
      values
    );

    return res.status(200).json({ opportunity: mapOpportunityRow(result.rows[0]) });
  } catch (err) {
    console.error('Update opportunity error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * DELETE /api/opportunities/:id  — nonprofit_admin only, must own via nonprofit
 */
async function deleteOpportunity(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const ownership = await pool.query(
      `SELECT o.id FROM opportunities o
       JOIN nonprofits n ON n.id = o.nonprofit_id
       WHERE o.id = $1 AND n.user_id = $2`,
      [id, userId]
    );
    if (ownership.rows.length === 0) {
      const exists = await pool.query('SELECT id FROM opportunities WHERE id = $1', [id]);
      if (exists.rows.length === 0) {
        return res.status(404).json({
          error: { code: 'OPPORTUNITY_NOT_FOUND', message: 'Opportunity not found.', details: null },
        });
      }
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Not the owning nonprofit admin.', details: null },
      });
    }

    await pool.query('DELETE FROM opportunities WHERE id = $1', [id]);

    return res.status(200).json({ message: 'Opportunity deleted successfully.' });
  } catch (err) {
    console.error('Delete opportunity error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

module.exports = {
  listOpportunities,
  getOpportunity,
  createOpportunity: [validate(...opportunityCreateValidation), createOpportunity],
  updateOpportunity: [validate(...opportunityUpdateValidation), updateOpportunity],
  deleteOpportunity: [validate(...opportunityIdValidation), deleteOpportunity],
};
