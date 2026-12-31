import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  uploadSingle,
  uploadMultiple,
  uploadVideoSingle,
  uploadStoryMediaSingle,
} from '../middleware/upload.js';
import {
  uploadImage,
  uploadVideo,
  uploadMedia,
  deleteImage,
  uploadMultipleImages,
} from '../controllers/uploadController.js';

const router = express.Router();

router.post('/image', protect, uploadSingle, uploadImage);
router.post('/file', protect, uploadSingle, uploadImage);
router.post('/video', protect, uploadVideoSingle, uploadVideo);
router.post('/media', protect, uploadStoryMediaSingle, uploadMedia);
router.delete('/image/:publicId', protect, deleteImage);
router.post('/images', protect, uploadMultiple, uploadMultipleImages);

export default router;
