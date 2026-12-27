import { body, validationResult } from 'express-validator';

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0]?.msg || 'Validation failed',
      errors: errors.array(),
    });
  }
  return next();
};

export const validateProject = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Project title is required')
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Project category is required')
    .isIn(['Web Development', 'Mobile App', 'AI/ML', 'Data Science', 'DevOps', 'Security', 'Other'])
    .withMessage('Invalid category'),

  body('status')
    .optional({ values: 'falsy' })
    .isIn(['open', 'in-progress', 'completed'])
    .withMessage('Invalid project status'),

  body('requiredSkills').optional().isArray().withMessage('Required skills must be an array'),
  body('githubUrl')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Invalid GitHub URL'),
  body('liveDemoUrl')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Invalid demo URL'),

  handleValidationErrors,
];

export const validateTask = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ min: 2, max: 140 })
    .withMessage('Task title must be between 2 and 140 characters'),
  body('description')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Task description too long'),
  body('status')
    .optional({ values: 'falsy' })
    .isIn(['todo', 'in-progress', 'review', 'done'])
    .withMessage('Invalid task status'),
  body('priority')
    .optional({ values: 'falsy' })
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid task priority'),
  handleValidationErrors,
];

export const validateMilestone = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Milestone title is required')
    .isLength({ min: 2, max: 140 })
    .withMessage('Milestone title must be between 2 and 140 characters'),
  body('description')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 500 })
    .withMessage('Milestone description too long'),
  body('status')
    .optional({ values: 'falsy' })
    .isIn(['planned', 'in-progress', 'completed'])
    .withMessage('Invalid milestone status'),
  handleValidationErrors,
];
