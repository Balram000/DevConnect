import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  getPostComments,
} from '../controllers/postController.js';
import { validatePost } from '../validators/postValidator.js';

const router = express.Router();

router.get('/', protect, getAllPosts);
router.get('/:id', protect, validateObjectId('id'), getPostById);
router.post('/', protect, validatePost, createPost);
router.put('/:id', protect, validateObjectId('id'), validatePost, updatePost);
router.delete('/:id', protect, validateObjectId('id'), deletePost);
router.post('/:id/like', protect, validateObjectId('id'), likePost);
router.get('/:id/comments', protect, validateObjectId('id'), getPostComments);

export default router;
