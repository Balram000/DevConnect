import express from 'express';
import { protect } from '../middleware/auth.js';
import { getGitHubProfile } from '../controllers/githubController.js';

const router = express.Router();

router.get('/:username', protect, getGitHubProfile);

export default router;
