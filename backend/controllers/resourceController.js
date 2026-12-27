/**
 * controllers/resourceController.js
 *
 * CRUD handlers for community resources (food banks, libraries, centers, etc.).
 * Resources are public for listing/reading; creation is restricted to
 * nonprofit_admins. Resources are not tied to a specific nonprofit, so any
 * nonprofit_admin may create one.
 */

const { pool } = require('../config/db');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');

const SELECT_RESOURCE_FIELDS = `
  id, name, description, category, address, city, state,
  zip_code, phone, contact_person, is_active, created_at
`;

function mapResourceRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    category: row.category ?? null,
    address: row.address ?? null,
    city: row.city ?? null,
    state: row.state ?? null,
    zip_code: row.zip_code ?? null,
    phone: row.phone ?? null,
    contact_person: row.contact_person ?? null,
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* Validation schemas                                                 */
/* ------------------------------------------------------------------ */

const resourceCreateValidation = [
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 255 }).withMessage('Name must be at most 255 characters.'),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }).withMessage('Description too long.'),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('Category must be at most 100 characters.'),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 255 }).withMessage('Address must be at most 255 characters.'),
  body('city').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('City must be at most 100 characters.'),
  body('state').optional({ checkFalsy: true }).trim().isLength({ max: 50 }).withMessage('State must be at most 50 characters.'),
  body('zip_code').optional({ checkFalsy: true }).trim().isLength({ max: 20 }).withMessage('Zip code must be at most 20 characters.'),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }).withMessage('Phone must be at most 30 characters.'),
  body('contact_person').optional({ checkFalsy: true }).trim().isLength({ max: 200 }).withMessage('Contact person must be at most 200 characters.'),
  body('is_active').optional({ checkFalsy: true }).isBoolean().withMessage('is_active must be a boolean.'),
];

const resourceUpdateValidation = [
  body('name').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Name cannot be empty.').isLength({ max: 255 }),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 65535 }),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('city').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('state').optional({ checkFalsy: true }).trim().isLength({ max: 50 }),
  body('zip_code').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
  body('contact_person').optional({ checkFalsy: true }).trim().isLength({ max: 200 }),
  body('is_active').optional({ checkFalsy: true }).isBoolean().withMessage('is_active must be a boolean.'),
];

const resourceIdValidation = [
  body('id').optional(),
  // path param validated in routes
];

/* ------------------------------------------------------------------ */
/* Handlers                                                           */
/* ------------------------------------------------------------------ */

/**
 * GET /api/resources  — public list
 */
async function listResources(req, res) {
  try {
    const result = await pool.query(
      `SELECT ${SELECT_RESOURCE_FIELDS} FROM resources
       ORDER BY name ASC`
    );
    const resources = result.rows.map(mapResourceRow);
    return res.status(200).json({ resources, count: resources.length });
  } catch (err) {
    console.error('List resources error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * GET /api/resources/:id  — public single
 */
async function getResource(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT ${SELECT_RESOURCE_FIELDS} FROM resources WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Resource not found.', details: null },
      });
    }
    return res.status(200).json({ resource: mapResourceRow(result.rows[0]) });
  } catch (err) {
    console.error('Get resource error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * POST /api/resources  — nonprofit_admin only
 */
async function createResource(req, res) {
  try {
    const {
      name, description, category, address, city, state, zip_code,
      phone, contact_person, is_active,
    } = req.body;

    const result = await pool.query(
      `INSERT INTO resources
        (name, description, category, address, city, state, zip_code,
         phone, contact_person, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING ${SELECT_RESOURCE_FIELDS}`,
      [
        name, description, category, address, city, state, zip_code,
        phone, contact_person, is_active !== undefined ? is_active : true,
      ]
    );

    return res.status(201).json({ resource: mapResourceRow(result.rows[0]) });
  } catch (err) {
    console.error('Create resource error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

/**
 * PUT /api/resources/:id  — nonprofit_admin only
 * (Spec does not restrict resource editing to owners; any nonprofit_admin may edit.)
 */
async function updateResource(req, res) {
  try {
    const { id } = req.params;

    const existing = await pool.query('SELECT id FROM resources WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Resource not found.', details: null },
      });
    }

    const {
      name, description, category, address, city, state, zip_code,
      phone, contact_person, is_active,
    } = req.body;

    const updates = [];
    const values = [];
    let idx = 1;

    const fields = {
      name, description, category, address, city, state, zip_code,
      phone, contact_person, is_active,
    };

    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) {
        updates.push(`${key} = $${idx++}`);
        values.push(val);
      }
    }

    if (updates.length === 0) {
      const current = await pool.query(
        `SELECT ${SELECT_RESOURCE_FIELDS} FROM resources WHERE id = $1`,
        [id]
      );
      return res.status(200).json({ resource: mapResourceRow(current.rows[0]) });
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE resources SET ${updates.join(', ')} WHERE id = $${idx}
       RETURNING ${SELECT_RESOURCE_FIELDS}`,
      values
    );

    return res.status(200).json({ resource: mapResourceRow(result.rows[0]) });
  } catch (err) {
    console.error('Update resource error:', err.message);
    return res.status(500).json({
      error: { code: 'SERVER_ERROR', message: 'Internal server error.', details: null },
    });
  }
}

module.exports = {
  listResources,
  getResource,
  createResource: [validate(...resourceCreateValidation), createResource],
  updateResource: [validate(...resourceUpdateValidation), updateResource],
};
