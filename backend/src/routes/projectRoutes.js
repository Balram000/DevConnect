import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  updateMemberRole,
  removeProjectMember,
} from '../controllers/projectController.js';
import { validateProject } from '../validators/projectValidator.js';

const router = express.Router();

router.get('/', protect, getAllProjects);
router.get('/:id', protect, validateObjectId('id'), getProjectById);
router.post('/', protect, validateProject, createProject);
router.put('/:id', protect, validateObjectId('id'), validateProject, updateProject);
router.delete('/:id', protect, validateObjectId('id'), deleteProject);
router.get('/:id/members', protect, validateObjectId('id'), getProjectMembers);
router.post('/:id/members', protect, validateObjectId('id'), addProjectMember);
router.put('/:id/members/:userId/role', protect, validateObjectId('id', 'userId'), updateMemberRole);
router.delete('/:id/members/:userId', protect, validateObjectId('id', 'userId'), removeProjectMember);

export default router;
