import { body, validationResult } from 'express-validator';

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

export const validateUserUpdate = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('Username must be between 3 and 20 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Invalid email format')
    .normalizeEmail(),
  handleValidation,
];

export const validateChangePassword = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6, max: 128 })
    .withMessage('New password must be between 6 and 128 characters'),
  handleValidation,
];

export const validateReport = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Report reason is required')
    .isLength({ max: 200 })
    .withMessage('Report reason must not exceed 200 characters'),
  body('category')
    .optional({ values: 'falsy' })
    .isIn(['spam', 'harassment', 'inappropriate_content', 'fake_account', 'copyright', 'other'])
    .withMessage('Invalid report category'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('reportedUser').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid reportedUser ID'),
  body('reportedPost').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid reportedPost ID'),
  body('reportedProject').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid reportedProject ID'),
  body().custom((value) => {
    if (!value?.reportedUser && !value?.reportedPost && !value?.reportedProject) {
      throw new Error('Report target is required');
    }
    return true;
  }),
  handleValidation,
];

export const validateConversation = [
  body('participantIds')
    .isArray({ min: 1 })
    .withMessage('participantIds must be a non-empty array'),
  body('participantIds.*').isMongoId().withMessage('Each participantId must be a valid user ID'),
  body('isGroup').optional().isBoolean().withMessage('isGroup must be a boolean'),
  body('groupName')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Group name must not exceed 80 characters'),
  body('groupAvatar')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Invalid group avatar'),
  handleValidation,
];

export const validateMessage = [
  body('content')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 4000 })
    .withMessage('Message must not exceed 4000 characters'),
  body('attachments')
    .optional()
    .isArray({ max: 5 })
    .withMessage('Up to 5 attachments are allowed per message'),
  body().custom((value) => {
    const hasContent = typeof value?.content === 'string' && value.content.trim().length > 0;
    const hasAttachments = Array.isArray(value?.attachments) && value.attachments.length > 0;
    if (!hasContent && !hasAttachments) {
      throw new Error('Message content or attachment is required');
    }
    return true;
  }),
  handleValidation,
];

export const validateCollaborationRequest = [
  body('message')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Message must not exceed 1000 characters'),
  body('role')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage('Role must be between 1 and 60 characters'),
  handleValidation,
];

export const validateCollaborationInvite = [
  body('userId').notEmpty().withMessage('Developer userId is required').isMongoId().withMessage('Invalid developer userId'),
  body('role')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage('Role must be between 1 and 60 characters'),
  body('message')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Message must not exceed 1000 characters'),
  handleValidation,
];
