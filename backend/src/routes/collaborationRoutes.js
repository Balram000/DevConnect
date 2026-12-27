import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validateCollaborationRequest, validateCollaborationInvite } from '../validators/commonValidator.js';
import {
  getMyCollaborationRequests,
  requestCollaboration,
  inviteCollaborator,
  acceptCollaboration,
  rejectCollaboration,
} from '../controllers/collaborationController.js';

const router = express.Router();

router.get('/', protect, getMyCollaborationRequests);
router.post('/:projectId/request', protect, validateObjectId('projectId'), validateCollaborationRequest, requestCollaboration);
router.post('/:projectId/invite', protect, validateObjectId('projectId'), validateCollaborationInvite, inviteCollaborator);
router.put('/:requestId/accept', protect, validateObjectId('requestId'), acceptCollaboration);
router.put('/:requestId/reject', protect, validateObjectId('requestId'), rejectCollaboration);

export default router;
