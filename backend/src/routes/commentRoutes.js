import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getCommentById,
  createComment,
  updateComment,
  deleteComment,
  replyToComment,
} from '../controllers/commentController.js';
import { validateComment } from '../validators/postValidator.js';

const router = express.Router();

router.get('/:id', protect, validateObjectId('id'), getCommentById);
router.post('/posts/:postId/comments', protect, validateObjectId('postId'), validateComment, createComment);
router.put('/:id', protect, validateObjectId('id'), validateComment, updateComment);
router.delete('/:id', protect, validateObjectId('id'), deleteComment);
router.post('/:id/reply', protect, validateObjectId('id'), validateComment, replyToComment);

export default router;
