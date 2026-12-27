import express from 'express';
import { protect } from '../middleware/auth.js';
import { uploadSingle, uploadMultiple } from '../middleware/upload.js';
import {
  uploadImage,
  deleteImage,
  uploadMultipleImages,
} from '../controllers/uploadController.js';

const router = express.Router();

router.post('/image', protect, uploadSingle, uploadImage);
router.post('/file', protect, uploadSingle, uploadImage);
router.delete('/image/:publicId', protect, deleteImage);
router.post('/images', protect, uploadMultiple, uploadMultipleImages);

export default router;
