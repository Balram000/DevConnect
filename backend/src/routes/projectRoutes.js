import express from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  toggleProjectBookmark,
  getProjectMembers,
  addProjectMember,
  updateMemberRole,
  removeProjectMember,
  addProjectTask,
  updateProjectTask,
  deleteProjectTask,
  addProjectMilestone,
  updateProjectMilestone,
  deleteProjectMilestone,
} from '../controllers/projectController.js';
import { validateProject, validateTask, validateMilestone } from '../validators/projectValidator.js';

const router = express.Router();

router.get('/', protect, getAllProjects);
router.get('/:id', protect, validateObjectId('id'), getProjectById);
router.post('/', protect, validateProject, createProject);
router.put('/:id', protect, validateObjectId('id'), validateProject, updateProject);
router.delete('/:id', protect, validateObjectId('id'), deleteProject);
router.post('/:id/bookmark', protect, validateObjectId('id'), toggleProjectBookmark);

router.get('/:id/members', protect, validateObjectId('id'), getProjectMembers);
router.post('/:id/members', protect, validateObjectId('id'), addProjectMember);
router.put('/:id/members/:userId/role', protect, validateObjectId('id', 'userId'), updateMemberRole);
router.delete('/:id/members/:userId', protect, validateObjectId('id', 'userId'), removeProjectMember);

router.post('/:id/tasks', protect, validateObjectId('id'), validateTask, addProjectTask);
router.put('/:id/tasks/:taskId', protect, validateObjectId('id', 'taskId'), updateProjectTask);
router.delete('/:id/tasks/:taskId', protect, validateObjectId('id', 'taskId'), deleteProjectTask);

router.post('/:id/milestones', protect, validateObjectId('id'), validateMilestone, addProjectMilestone);
router.put('/:id/milestones/:milestoneId', protect, validateObjectId('id', 'milestoneId'), updateProjectMilestone);
router.delete('/:id/milestones/:milestoneId', protect, validateObjectId('id', 'milestoneId'), deleteProjectMilestone);

export default router;
