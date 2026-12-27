import { body, validationResult } from 'express-validator';

export const validateProfileUpdate = [
  body('fullName').optional({ values: 'falsy' }).trim().isLength({ min: 1, max: 100 }).withMessage('Full name must be between 1 and 100 characters'),
  body('bio').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Bio must be less than 500 characters'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Location must be less than 120 characters'),
  body('avatar').optional({ values: 'falsy' }).isString().withMessage('Invalid avatar'),
  body('coverImage').optional({ values: 'falsy' }).isString().withMessage('Invalid cover image'),
  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('experience').optional().isArray().withMessage('Experience must be an array'),
  body('education').optional().isArray().withMessage('Education must be an array'),
  body('githubUrl').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Invalid GitHub URL'),
  body('linkedinUrl').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Invalid LinkedIn URL'),
  body('portfolioUrl').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Invalid portfolio URL'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0]?.msg || 'Validation failed',
        errors: errors.array(),
      });
    }
    next();
  },
];
