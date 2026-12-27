import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validateUserUpdate } from '../validators/commonValidator.js';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchUsers,
  getBlockedUsers,
  blockUser,
  unblockUser,
} from '../controllers/userController.js';

const router = express.Router();

router.get('/', protect, getAllUsers);
router.get('/search', protect, searchUsers);
router.get('/blocked', protect, getBlockedUsers);
router.post('/:id/block', protect, validateObjectId('id'), blockUser);
router.delete('/:id/block', protect, validateObjectId('id'), unblockUser);
router.get('/:id', protect, validateObjectId('id'), getUserById);
router.put('/:id', protect, validateObjectId('id'), validateUserUpdate, updateUser);
router.delete('/:id', protect, validateObjectId('id'), deleteUser);

export default router;
