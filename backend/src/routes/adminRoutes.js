import express from 'express';
import { protect, admin } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAdminStats,
  getAdminActivity,
  getAllUsersAdmin,
  getUserDetailsAdmin,
  suspendUser,
  activateUser,
  updateUserRoleAdmin,
  deleteUserAdmin,
  getAllReports,
  reviewReport,
  resolveReport,
  dismissReport,
  getAllPostsAdmin,
  removePostAdmin,
  restorePostAdmin,
  deletePostAdmin,
  getAllProjectsAdmin,
  removeProjectAdmin,
  restoreProjectAdmin,
  deleteProjectAdmin,
  getAllCommentsAdmin,
  removeCommentAdmin,
  restoreCommentAdmin,
  deleteCommentAdmin,
  getRolesOverviewAdmin,
  getAuditLogsAdmin,
  getPlatformSettingsAdmin,
  updatePlatformSettingsAdmin,
} from '../controllers/adminController.js';
import {
  validateSuspendUser,
  validateUserRoleChange,
  validateModerationAction,
  validateReportModeration,
  validatePlatformSettings,
} from '../validators/adminValidator.js';

const router = express.Router();

router.use(protect, admin);

router.get('/stats', getAdminStats);
router.get('/activity', getAdminActivity);

// User Management & Roles
router.get('/users', getAllUsersAdmin);
router.get('/users/:id', validateObjectId('id'), getUserDetailsAdmin);
router.put('/users/:id/suspend', validateObjectId('id'), validateSuspendUser, suspendUser);
router.put('/users/:id/activate', validateObjectId('id'), activateUser);
router.put('/users/:id/role', validateObjectId('id'), validateUserRoleChange, updateUserRoleAdmin);
router.delete('/users/:id', validateObjectId('id'), deleteUserAdmin);

// Posts Management
router.get('/posts', getAllPostsAdmin);
router.put('/posts/:id/remove', validateObjectId('id'), validateModerationAction, removePostAdmin);
router.put('/posts/:id/restore', validateObjectId('id'), restorePostAdmin);
router.delete('/posts/:id', validateObjectId('id'), deletePostAdmin);

// Projects Management
router.get('/projects', getAllProjectsAdmin);
router.put('/projects/:id/remove', validateObjectId('id'), validateModerationAction, removeProjectAdmin);
router.put('/projects/:id/restore', validateObjectId('id'), restoreProjectAdmin);
router.delete('/projects/:id', validateObjectId('id'), deleteProjectAdmin);

// Comments Management
router.get('/comments', getAllCommentsAdmin);
router.put('/comments/:id/remove', validateObjectId('id'), validateModerationAction, removeCommentAdmin);
router.put('/comments/:id/restore', validateObjectId('id'), restoreCommentAdmin);
router.delete('/comments/:id', validateObjectId('id'), deleteCommentAdmin);

// Reports & Moderation
router.get('/reports', getAllReports);
router.put('/reports/:id/review', validateObjectId('id'), validateReportModeration, reviewReport);
router.put('/reports/:id/resolve', validateObjectId('id'), validateReportModeration, resolveReport);
router.put('/reports/:id/dismiss', validateObjectId('id'), validateReportModeration, dismissReport);

// Roles, Audit Logs & Platform Settings
router.get('/roles', getRolesOverviewAdmin);
router.get('/audit-logs', getAuditLogsAdmin);
router.get('/settings', getPlatformSettingsAdmin);
router.put('/settings', validatePlatformSettings, updatePlatformSettingsAdmin);

export default router;
