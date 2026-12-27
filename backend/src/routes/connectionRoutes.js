import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getMyConnections,
  getPendingRequests,
  sendConnectionRequest,
  cancelConnectionRequest,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
  discoverDevelopers,
} from '../controllers/connectionController.js';

const router = express.Router();

router.get('/', protect, getMyConnections);
router.get('/requests', protect, getPendingRequests);
router.get('/discover', protect, discoverDevelopers);
router.post('/:userId/request', protect, validateObjectId('userId'), sendConnectionRequest);
router.delete('/:requestId/cancel', protect, validateObjectId('requestId'), cancelConnectionRequest);
router.put('/:requestId/accept', protect, validateObjectId('requestId'), acceptConnectionRequest);
router.put('/:requestId/reject', protect, validateObjectId('requestId'), rejectConnectionRequest);
router.delete('/:userId', protect, validateObjectId('userId'), removeConnection);

export default router;
