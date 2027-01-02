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

export const validateSuspendUser = [
  body('reason')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Suspension reason cannot exceed 300 characters'),
  handleValidation,
];

export const validateUserRoleChange = [
  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['user', 'admin'])
    .withMessage('Role must be either user or admin'),
  handleValidation,
];

export const validateModerationAction = [
  body('reason')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Moderation reason cannot exceed 300 characters'),
  handleValidation,
];

export const validateReportModeration = [
  body('moderationNotes')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Moderation notes cannot exceed 1000 characters'),
  handleValidation,
];

export const validatePlatformSettings = [
  body('platformName')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Platform name must be between 2 and 80 characters'),
  body('platformDescription')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 400 })
    .withMessage('Platform description cannot exceed 400 characters'),
  body('maintenanceMode')
    .optional()
    .isBoolean()
    .withMessage('maintenanceMode must be a boolean'),
  body('allowNewRegistrations')
    .optional()
    .isBoolean()
    .withMessage('allowNewRegistrations must be a boolean'),
  body('moderation.requireEmailVerification')
    .optional()
    .isBoolean()
    .withMessage('requireEmailVerification must be a boolean'),
  body('moderation.autoReviewReportThreshold')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('autoReviewReportThreshold must be between 1 and 50'),
  body('moderation.enableAutomatedKeywordFilter')
    .optional()
    .isBoolean()
    .withMessage('enableAutomatedKeywordFilter must be a boolean'),
  body('notifications.emailAlertsOnReport')
    .optional()
    .isBoolean()
    .withMessage('emailAlertsOnReport must be a boolean'),
  body('notifications.weeklyDigestEnabled')
    .optional()
    .isBoolean()
    .withMessage('weeklyDigestEnabled must be a boolean'),
  body('notifications.systemAnnouncementsEnabled')
    .optional()
    .isBoolean()
    .withMessage('systemAnnouncementsEnabled must be a boolean'),
  handleValidation,
];
