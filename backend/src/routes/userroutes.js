import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchUsers,
} from '../controllers/userController.js';

const router = express.Router();

router.get('/', protect, getAllUsers);
router.get('/search', protect, searchUsers);
router.get('/:id', protect, validateObjectId('id'), getUserById);
router.put('/:id', protect, validateObjectId('id'), updateUser);
router.delete('/:id', protect, validateObjectId('id'), deleteUser);

export default router;
