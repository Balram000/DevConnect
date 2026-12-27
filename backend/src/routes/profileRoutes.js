import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validateProfileUpdate } from '../validators/profileValidator.js';
import {
  getMyProfile,
  updateMyProfile,
  getProfileByUserId,
  getProfileActivity,
} from '../controllers/profileController.js';

const router = express.Router();

router.get('/me', protect, getMyProfile);
router.put('/me', protect, validateProfileUpdate, updateMyProfile);
router.get('/:userId/activity', protect, validateObjectId('userId'), getProfileActivity);
router.get('/:userId', protect, validateObjectId('userId'), getProfileByUserId);

export default router;
