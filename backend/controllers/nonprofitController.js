/**
 * controllers/nonprofitController.js
 *
 * CRUD handlers for nonprofits. Nonprofit admins can only create/update/delete
 * nonprofits linked to their own user account (user_id foreign key).
 */

const { pool } = require('../config/db');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');

const SELECT_NONPROFIT_FIELDS = `
  id, user_id, name, description, mission, address, city, state,
  zip_code, phone, email, website, logo_url, created_at
`;

function mapNonprofitRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    description: row.description ?? null,
    mission: row.mission ?? null,
    address: row.address ?? null,
    city: row.city ?? null,
    state: row.state ?? null,
    zip_code: row.zip_code ?? null,
    phone: row.phone ?? null,
    email: row.email ?? null,
    website: row.website ?? null,
    logo_url: row.logo_url ?? null,
    created_at: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Validation schemas                                                 */
/* ------------------------------------------------------------------ */

const nonprofitCreateValidation = [
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 255 }).withMessage('Name must be at most 255 characters.'),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }).withMessage('Description too long.'),
  body('mission').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }).withMessage('Mission too long.'),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 255 }).withMessage('Address must be at most 255 characters.'),
  body('city').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('City must be at most 100 characters.'),
  body('state').optional({ checkFalsy: true }).trim().isLength({ max: 50 }).withMessage('State must be at most 50 characters.'),
  body('zip_code').optional({ checkFalsy: true }).trim().isLength({ max: 20 }).withMessage('Zip code must be at most 20 characters.'),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }).withMessage('Phone must be at most 30 characters.'),
  body('email').optional({ checkFalsy: true }).trim().normalizeEmail().isEmail().withMessage('A valid email is required.'),
  body('website').optional({ checkFalsy: true }).trim().isURL({ require_protocol: true }).withMessage('Website must be a valid URL.').isLength({ max: 255 }),
  body('logo_url').optional({ checkFalsy: true }).trim().isURL({ require_protocol: true }).withMessage('Logo URL must be a valid URL.').isLength({ max: 500 }),
];

const nonprofitUpdateValidation = [
  body('name').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Name cannot be empty.').isLength({ max: 255 }).withMessage('Name must be at most 255 characters.'),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }).withMessage('Description too long.'),
  body('mission').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }).withMessage('Mission too long.'),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 255 }).withMessage('Address must be at most 255 characters.'),
  body('city').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('City must be at most 100 characters.'),
  body('state').optional({ checkFalsy: true }).trim().isLength({ max: 50 }).withMessage('State must be at most 50 characters.'),
  body('zip_code').optional({ checkFalsy: true }).trim().isLength({ max: 20 }).withMessage('Zip code must be at most 20 characters.'),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }).withMessage('Phone must be at most 30 characters.'),
  body('email').optional({ checkFalsy: true }).trim().normalizeEmail().isEmail().withMessage('A valid email is required.'),
  body('website').optional({ checkFalsy: true }).trim().isURL({ require_protocol: true }).withMessage('Website must be a valid URL.').isLength({ max: 255 }),
  body('logo_url').optional({ checkFalsy: true }).trim().isURL({ require_protocol: true }).withMessage('Logo URL must be a valid URL.').isLength({ max: 500 }),
];

/* ------------------------------------------------------------------ */
/* Handlers                                                           */
/* ------------------------------------------------------------------ */

/**
 * GET /api/nonprofits  — public list
 */
async function listNonprofits(req, res) {
  try {
    const result = await pool.query(
      `SELECT ${SELECT_NONPROFIT_FIELDS} FROM nonprofits
       ORDER BY name ASC`
    );
    const nonprofits = result.rows.map(mapNonprofitRow);
    return res.status(200).json({ nonprofits, count: nonprofits.length });
  } catch (err) {
    console.error('List nonprofits error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * GET /api/nonprofits/:id  — public single
 */
async function getNonprofit(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT ${SELECT_NONPROFIT_FIELDS} FROM nonprofits WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NONPROFIT_NOT_FOUND', message: 'Nonprofit not found.', details: null },
      });
    }
    return res.status(200).json({ nonprofit: mapNonprofitRow(result.rows[0]) });
  } catch (err) {
    console.error('Get nonprofit error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * POST /api/nonprofits  — nonprofit_admin only, links to auth user
 */
async function createNonprofit(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      name, description, mission, address, city, state, zip_code,
      phone, email, website, logo_url,
    } = req.body;

    const userId = req.user.id;

    const result = await client.query(
      `INSERT INTO nonprofits
        (user_id, name, description, mission, address, city, state, zip_code, phone, email, website, logo_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING ${SELECT_NONPROFIT_FIELDS}`,
      [userId, name, description, mission, address, city, state, zip_code, phone, email, website, logo_url]
    );

    await client.query('COMMIT');

    return res.status(201).json({ nonprofit: mapNonprofitRow(result.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Create nonprofit error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  } finally {
    client.release();
  }
}

/**
 * PUT /api/nonprofits/:id  — nonprofit_admin only, must own the nonprofit
 */
async function updateNonprofit(req, res) {
  try {
    const { id } = req.params;

    // Ensure the nonprofit exists and belongs to this admin.
    const existing = await pool.query(
      'SELECT id, user_id FROM nonprofits WHERE id = $1',
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NONPROFIT_NOT_FOUND', message: 'Nonprofit not found.', details: null },
      });
    }
    if (existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'Not the owning nonprofit admin.', details: null },
      });
    }

    const {
      name, description, mission, address, city, state, zip_code,
      phone, email, website, logo_url,
    } = req.body;

    // Build a dynamic UPDATE so only provided fields change.
    const updates = [];
    const values = [];
    let idx = 1;

    const fields = {
      name, description, mission, address, city, state,
      zip_code, phone, email, website, logo_url,
    };

    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) {
        updates.push(`${key} = $${idx++}`);
        values.push(val);
      }
    }

    if (updates.length === 0) {
      // Nothing to change — return the current record.
      const current = await pool.query(
        `SELECT ${SELECT_NONPROFIT_FIELDS} FROM nonprofits WHERE id = $1`,
        [id]
      );
      return res.status(200).json({ nonprofit: mapNonprofitRow(current.rows[0]) });
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE nonprofits SET ${updates.join(', ')} WHERE id = $${idx}
       RETURNING ${SELECT_NONPROFIT_FIELDS}`,
      values
    );

    return res.status(200).json({ nonprofit: mapNonprofitRow(result.rows[0]) });
  } catch (err) {
    console.error('Update nonprofit error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

module.exports = {
  listNonprofits,
  getNonprofit,
  createNonprofit: [validate(...nonprofitCreateValidation), createNonprofit],
  updateNonprofit: [validate(...nonprofitUpdateValidation), updateNonprofit],
};
