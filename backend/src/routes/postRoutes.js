import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAllPosts,
  getTrendingHashtags,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  toggleBookmark,
  sharePost,
  getPostComments,
} from '../controllers/postController.js';
import { validatePost } from '../validators/postValidator.js';

const router = express.Router();

router.get('/', protect, getAllPosts);
router.get('/trending-hashtags', protect, getTrendingHashtags);
router.get('/:id', protect, validateObjectId('id'), getPostById);
router.post('/', protect, validatePost, createPost);
router.put('/:id', protect, validateObjectId('id'), validatePost, updatePost);
router.delete('/:id', protect, validateObjectId('id'), deletePost);
router.post('/:id/like', protect, validateObjectId('id'), likePost);
router.post('/:id/bookmark', protect, validateObjectId('id'), toggleBookmark);
router.post('/:id/share', protect, validateObjectId('id'), sharePost);
router.get('/:id/comments', protect, validateObjectId('id'), getPostComments);

export default router;
