/**
 * middleware/validate.js
 *
 * Express-validator helpers. `validate(schema)` runs the validator chain and
 * returns a consistent 400 VALIDATION_ERROR response on failure, matching the
 * API error envelope documented in the spec.
 */

const { validationResult } = require('express-validator');

/**
 * Build a validation-error detail object from express-validator errors.
 * @param {import('express-validator').ValidationError[]} errors
 * @returns {Record<string, string[]>}
 */
function formatValidationErrors(errors) {
  const details = {};
  for (const err of errors) {
    const field = err.path || err.param || 'unknown';
    if (!details[field]) {
      details[field] = [];
    }
    details[field].push(err.msg);
  }
  return details;
}

/**
 * Middleware factory. Pass one or more express-validator check() instances.
 * @param  {...any} checks
 * @returns {(req, res, next) => void}
 */
function validate(...checks) {
  return [
    ...checks,
    (req, res, next) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed.',
            details: formatValidationErrors(errors.array()),
          },
        });
      }
      next();
    },
  ];
}

module.exports = {
  validate,
  formatValidationErrors,
};
