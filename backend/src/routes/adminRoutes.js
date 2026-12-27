import express from 'express';
import { protect, admin } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAdminStats,
  getAdminActivity,
  getAllUsersAdmin,
  suspendUser,
  activateUser,
  deleteUserAdmin,
  getAllReports,
  resolveReport,
  dismissReport,
  getAllPostsAdmin,
  deletePostAdmin,
  getAllProjectsAdmin,
  deleteProjectAdmin,
} from '../controllers/adminController.js';

const router = express.Router();

router.get('/stats', protect, admin, getAdminStats);
router.get('/activity', protect, admin, getAdminActivity);
router.get('/users', protect, admin, getAllUsersAdmin);
router.put('/users/:id/suspend', protect, admin, validateObjectId('id'), suspendUser);
router.put('/users/:id/activate', protect, admin, validateObjectId('id'), activateUser);
router.delete('/users/:id', protect, admin, validateObjectId('id'), deleteUserAdmin);
router.get('/reports', protect, admin, getAllReports);
router.put('/reports/:id/resolve', protect, admin, validateObjectId('id'), resolveReport);
router.put('/reports/:id/dismiss', protect, admin, validateObjectId('id'), dismissReport);
router.get('/posts', protect, admin, getAllPostsAdmin);
router.delete('/posts/:id', protect, admin, validateObjectId('id'), deletePostAdmin);
router.get('/projects', protect, admin, getAllProjectsAdmin);
router.delete('/projects/:id', protect, admin, validateObjectId('id'), deleteProjectAdmin);

export default router;
