import { body, validationResult } from 'express-validator';

const isSafeMediaUrl = (val) => {
  if (typeof val !== 'string') return false;
  return val.startsWith('/uploads/') || /^https?:\/\//i.test(val);
};

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0]?.msg || 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

export const validateCreateVideo = [
  body('videoUrl')
    .trim()
    .notEmpty()
    .withMessage('Video URL is required')
    .custom(isSafeMediaUrl)
    .withMessage('Invalid video URL'),
  body('thumbnailUrl')
    .optional({ values: 'falsy' })
    .trim()
    .custom(isSafeMediaUrl)
    .withMessage('Invalid thumbnail URL'),
  body('caption')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Caption cannot exceed 2000 characters'),
  body('duration')
    .optional()
    .isFloat({ min: 0, max: 600 })
    .withMessage('Invalid video duration'),
  body('section')
    .optional()
    .isIn(['general', 'feed', 'projects', 'discover', 'profile', 'tutorials'])
    .withMessage('Invalid video section'),
  handleValidation,
];

export const validateVideoComment = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters'),
  handleValidation,
];
