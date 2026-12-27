import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getMyCollaborationRequests,
  requestCollaboration,
  acceptCollaboration,
  rejectCollaboration,
} from '../controllers/collaborationController.js';

const router = express.Router();

router.get('/', protect, getMyCollaborationRequests);
router.post('/:projectId/request', protect, validateObjectId('projectId'), requestCollaboration);
router.put('/:requestId/accept', protect, validateObjectId('requestId'), acceptCollaboration);
router.put('/:requestId/reject', protect, validateObjectId('requestId'), rejectCollaboration);

export default router;
