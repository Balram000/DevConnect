import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  getDashboardStats,
  getRecentActivity,
  getPendingRequests,
  getDashboardOverview,
} from '../controllers/dashboardController.js';

const router = express.Router();

router.get('/stats', protect, getDashboardStats);
router.get('/activity', protect, getRecentActivity);
router.get('/pending-requests', protect, getPendingRequests);
router.get('/overview', protect, getDashboardOverview);

export default router;
