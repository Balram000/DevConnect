import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createStory,
  getActiveStories,
  viewStory,
  getStoryViewers,
  reactToStory,
  replyToStory,
  deleteStory,
} from '../controllers/storyController.js';
import {
  validateCreateStory,
  validateStoryReaction,
  validateStoryReply,
} from '../validators/storyValidator.js';

const router = express.Router();

router.use(protect);

router.get('/', getActiveStories);
router.post('/', validateCreateStory, createStory);
router.post('/:id/view', validateObjectId('id'), viewStory);
router.get('/:id/viewers', validateObjectId('id'), getStoryViewers);
router.post('/:id/react', validateObjectId('id'), validateStoryReaction, reactToStory);
router.post('/:id/reply', validateObjectId('id'), validateStoryReply, replyToStory);
router.delete('/:id', validateObjectId('id'), deleteStory);

export default router;
