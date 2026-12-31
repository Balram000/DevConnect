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

export const validateCreateStory = [
  body('mediaUrl')
    .trim()
    .notEmpty()
    .withMessage('Story media URL is required')
    .custom(isSafeMediaUrl)
    .withMessage('Invalid media URL'),
  body('mediaType')
    .isIn(['image', 'video'])
    .withMessage('mediaType must be image or video'),
  body('caption')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Caption cannot exceed 300 characters'),
  body('duration')
    .optional()
    .isFloat({ min: 1, max: 60 })
    .withMessage('Duration must be between 1 and 60 seconds'),
  handleValidation,
];

export const validateStoryReaction = [
  body('emoji')
    .trim()
    .notEmpty()
    .withMessage('Reaction emoji is required')
    .isLength({ min: 1, max: 8 })
    .withMessage('Invalid reaction emoji'),
  handleValidation,
];

export const validateStoryReply = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Reply message is required')
    .isLength({ min: 1, max: 500 })
    .withMessage('Reply cannot exceed 500 characters'),
  handleValidation,
];
