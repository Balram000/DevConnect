import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createVideo,
  getVideos,
  viewVideo,
  likeVideo,
  toggleVideoBookmark,
  shareVideo,
  getVideoComments,
  addVideoComment,
  deleteVideo,
} from '../controllers/videoController.js';
import { validateCreateVideo, validateVideoComment } from '../validators/videoValidator.js';

const router = express.Router();

router.use(protect);

router.get('/', getVideos);
router.post('/', validateCreateVideo, createVideo);
router.post('/:id/view', validateObjectId('id'), viewVideo);
router.post('/:id/like', validateObjectId('id'), likeVideo);
router.post('/:id/bookmark', validateObjectId('id'), toggleVideoBookmark);
router.post('/:id/share', validateObjectId('id'), shareVideo);
router.get('/:id/comments', validateObjectId('id'), getVideoComments);
router.post('/:id/comments', validateObjectId('id'), validateVideoComment, addVideoComment);
router.delete('/:id', validateObjectId('id'), deleteVideo);

export default router;
