import { body, validationResult } from 'express-validator';

const isSafeMediaUrl = (val) => {
  if (typeof val !== 'string') return false;
  return val.startsWith('/uploads/') || /^https?:\/\//i.test(val);
};

export const validatePost = [
  body('content')
    .trim()
    .notEmpty().withMessage('Post content is required')
    .isLength({ min: 1, max: 5000 }).withMessage('Post content must be between 1 and 5000 characters'),

  body('images')
    .optional()
    .isArray({ max: 6 }).withMessage('Up to 6 images are allowed')
    .custom((arr) => arr.every(isSafeMediaUrl)).withMessage('Invalid image URL'),

  body('video.url')
    .optional({ values: 'falsy' })
    .isString()
    .custom(isSafeMediaUrl).withMessage('Invalid video URL'),

  body('video.thumbnailUrl')
    .optional({ values: 'falsy' })
    .isString()
    .custom(isSafeMediaUrl).withMessage('Invalid video thumbnail URL'),

  body('video.duration')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 600 }).withMessage('Invalid video duration'),

  body('codeSnippet.code')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 10000 }).withMessage('Code snippet cannot exceed 10000 characters'),

  body('codeSnippet.language')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 40 }).withMessage('Language name too long'),

  body('codeSnippet.filename')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 100 }).withMessage('Filename too long'),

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

export const validateComment = [
  body('content')
    .trim()
    .notEmpty().withMessage('Comment content is required')
    .isLength({ min: 1, max: 1000 }).withMessage('Comment must be between 1 and 1000 characters'),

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
