import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getMyConversations,
  createConversation,
  getConversationMessages,
  sendMessage,
  markAsRead,
} from '../controllers/chatController.js';

const router = express.Router();

router.get('/conversations', protect, getMyConversations);
router.post('/conversations', protect, createConversation);
router.get('/conversations/:conversationId/messages', protect, validateObjectId('conversationId'), getConversationMessages);
router.post('/conversations/:conversationId/messages', protect, validateObjectId('conversationId'), sendMessage);
router.put('/conversations/:conversationId/read', protect, validateObjectId('conversationId'), markAsRead);

export default router;
