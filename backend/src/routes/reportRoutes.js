import express from 'express';
import { protect } from '../middleware/auth.js';
import { createReport } from '../controllers/reportController.js';
import { validateReport } from '../validators/commonValidator.js';

const router = express.Router();

router.post('/', protect, validateReport, createReport);

export default router;
