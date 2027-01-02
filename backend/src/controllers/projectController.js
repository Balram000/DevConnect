import Project from '../models/project.model.js';
import CollaborationRequest from '../models/collaborationRequest.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginateResults } from '../utils/pagination.js';
import { createNotification } from '../utils/notify.js';
import { escapeRegex } from '../utils/sanitize.js';

const enrichProjects = async (projects) => {
  const userIds = new Set();
  for (const p of projects) {
    if (p.owner?._id) userIds.add(p.owner._id.toString());
    for (const m of p.members || []) {
      if (m?._id) userIds.add(m._id.toString());
    }
  }
  const profiles = await Profile.find({ user: { $in: Array.from(userIds) } }).select('user fullName avatar');
  const profileMap = new Map(profiles.map((pr) => [pr.user.toString(), pr]));

  return projects.map((project) => {
    const obj = project.toObject ? project.toObject() : project;
    if (obj.owner?._id) {
      obj.owner.profile = profileMap.get(obj.owner._id.toString()) || null;
    }
    if (Array.isArray(obj.members)) {
      obj.members = obj.members.map((m) =>
        m?._id ? { ...m, profile: profileMap.get(m._id.toString()) || null } : m
      );
    }
    return obj;
  });
};

const isTeamMember = (project, userId) => {
  const uid = userId.toString();
  return (
    project.owner.toString() === uid ||
    project.members.some((m) => m.toString() === uid)
  );
};

const populateProjectFull = (projectId) =>
  Project.findById(projectId)
    .populate('owner', 'username email')
    .populate('members', 'username email')
    .populate('activity.user', 'username')
    .populate('tasks.assignee', 'username email')
    .populate('tasks.createdBy', 'username');

// @desc    Get all projects
// @route   GET /api/v1/projects
// @access  Private
export const getAllProjects = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, category, status, skills, search, owner, bookmarked } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const filter = { isRemoved: { $ne: true } };
  if (category && category !== 'all') filter.category = category;
  if (status && status !== 'all') filter.status = status;
  if (owner) filter.owner = owner;
  if (bookmarked === 'true') filter.bookmarks = req.user._id;

  if (skills) {
    const skillArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => new RegExp(escapeRegex(s), 'i'));
    if (skillArray.length > 0) {
      filter.requiredSkills = { $in: skillArray };
    }
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { requiredSkills: regex }];
  }

  const total = await Project.countDocuments(filter);
  const projects = await Project.find(filter)
    .populate('owner', 'username email')
    .populate('members', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const enriched = await enrichProjects(projects);
  const result = paginateResults(enriched, parseInt(page, 10) || 1, limitNum, total);

  res.status(200).json(new ApiResponse(200, result, 'Projects fetched successfully'));
});

// @desc    Get project by ID
// @route   GET /api/v1/projects/:id
// @access  Private
export const getProjectById = asyncHandler(async (req, res) => {
  const project = await populateProjectFull(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  const [enriched] = await enrichProjects([project]);

  const myRequest = await CollaborationRequest.findOne({
    project: project._id,
    requester: req.user._id,
  }).sort({ createdAt: -1 });

  let requests = [];
  if (project.owner._id.toString() === req.user._id.toString()) {
    requests = await CollaborationRequest.find({ project: project._id, status: 'pending' })
      .populate('requester', 'username email')
      .populate('invitedBy', 'username email')
      .sort({ createdAt: -1 });
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        ...enriched,
        myCollaborationRequest: myRequest || null,
        pendingRequests: requests,
      },
      'Project fetched successfully'
    )
  );
});

// @desc    Create project
// @route   POST /api/v1/projects
// @access  Private
export const createProject = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    images,
    requiredSkills,
    category,
    status,
    githubUrl,
    liveDemoUrl,
  } = req.body;

  const project = await Project.create({
    owner: req.user._id,
    title,
    description,
    images: Array.isArray(images) ? images : [],
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills.filter(Boolean) : [],
    category,
    status: status || 'open',
    githubUrl: githubUrl || '',
    liveDemoUrl: liveDemoUrl || '',
    members: [req.user._id],
    memberRoles: [{ user: req.user._id, role: 'Owner' }],
    activity: [{ user: req.user._id, action: 'created this project' }],
  });

  const populatedProject = await Project.findById(project._id)
    .populate('owner', 'username email')
    .populate('members', 'username email');

  const [enriched] = await enrichProjects([populatedProject]);
  res.status(201).json(new ApiResponse(201, enriched, 'Project created successfully'));
});

// @desc    Update project
// @route   PUT /api/v1/projects/:id
// @access  Private
export const updateProject = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    images,
    requiredSkills,
    category,
    status,
    githubUrl,
    liveDemoUrl,
  } = req.body;

  const project = await Project.findById(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (title !== undefined) project.title = title;
  if (description !== undefined) project.description = description;
  if (images !== undefined) project.images = images;
  if (requiredSkills !== undefined) project.requiredSkills = requiredSkills.filter(Boolean);
  if (category !== undefined) project.category = category;
  if (status !== undefined) project.status = status;
  if (githubUrl !== undefined) project.githubUrl = githubUrl;
  if (liveDemoUrl !== undefined) project.liveDemoUrl = liveDemoUrl;

  project.activity.push({ user: req.user._id, action: 'updated project details' });
  await project.save();

  const updatedProject = await populateProjectFull(project._id);
  const [enriched] = await enrichProjects([updatedProject]);
  res.status(200).json(new ApiResponse(200, enriched, 'Project updated successfully'));
});

// @desc    Delete project
// @route   DELETE /api/v1/projects/:id
// @access  Private
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  await CollaborationRequest.deleteMany({ project: project._id });
  await project.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Project deleted successfully'));
});

// @desc    Bookmark / unbookmark project
// @route   POST /api/v1/projects/:id/bookmark
// @access  Private
export const toggleProjectBookmark = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  const uid = req.user._id.toString();
  const alreadySaved = (project.bookmarks || []).some((id) => id.toString() === uid);
  if (alreadySaved) {
    project.bookmarks = project.bookmarks.filter((id) => id.toString() !== uid);
  } else {
    project.bookmarks.push(req.user._id);
  }
  await project.save();

  res.status(200).json(
    new ApiResponse(
      200,
      { _id: project._id, bookmarks: project.bookmarks, bookmarked: !alreadySaved },
      alreadySaved ? 'Project removed from saved' : 'Project saved'
    )
  );
});

// @desc    Get project members
// @route   GET /api/v1/projects/:id/members
// @access  Private
export const getProjectMembers = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate('members', 'username email');

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  res.status(200).json(new ApiResponse(200, project.members, 'Members fetched successfully'));
});

// @desc    Add member to project
// @route   POST /api/v1/projects/:id/members
// @access  Private
export const addProjectMember = asyncHandler(async (req, res) => {
  const { userId, role = 'Contributor' } = req.body;

  const [project, targetUser] = await Promise.all([
    Project.findById(req.params.id),
    userId ? User.findById(userId) : Promise.resolve(null),
  ]);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!targetUser || targetUser.isSuspended) {
    return res.status(404).json(new ApiResponse(404, null, 'Target user not found'));
  }

  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (project.members.some((m) => m.toString() === userId.toString())) {
    return res.status(400).json(new ApiResponse(400, null, 'User is already a member'));
  }

  project.members.push(userId);
  project.memberRoles.push({ user: userId, role });
  project.activity.push({ user: req.user._id, action: `added a new team member (${role})` });
  await project.save();

  await createNotification({
    recipient: userId,
    type: 'collaboration',
    title: 'Added to Project',
    message: `You have been added to project: ${project.title}`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const updatedProject = await populateProjectFull(project._id);
  res.status(200).json(new ApiResponse(200, updatedProject, 'Member added successfully'));
});

// @desc    Update member role
// @route   PUT /api/v1/projects/:id/members/:userId/role
// @access  Private
export const updateMemberRole = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const { role } = req.body;

  if (!role || !role.trim()) {
    return res.status(400).json(new ApiResponse(400, null, 'Role is required'));
  }

  const project = await Project.findById(id);
  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const existing = project.memberRoles.find((mr) => mr.user.toString() === userId);
  if (existing) {
    existing.role = role.trim();
  } else {
    project.memberRoles.push({ user: userId, role: role.trim() });
  }
  project.activity.push({ user: req.user._id, action: `updated a member role to ${role.trim()}` });
  await project.save();

  res.status(200).json(new ApiResponse(200, project, 'Member role updated'));
});

// @desc    Remove member from project
// @route   DELETE /api/v1/projects/:id/members/:userId
// @access  Private
export const removeProjectMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const project = await Project.findById(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString() && userId !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (project.owner.toString() === userId) {
    return res.status(400).json(new ApiResponse(400, null, 'Cannot remove project owner'));
  }

  project.members = project.members.filter((id) => id.toString() !== userId);
  project.memberRoles = project.memberRoles.filter((mr) => mr.user.toString() !== userId);
  project.activity.push({ user: req.user._id, action: 'removed a team member' });
  await project.save();

  const updatedProject = await populateProjectFull(project._id);
  res.status(200).json(new ApiResponse(200, updatedProject, 'Member removed successfully'));
});

// @desc    Add task to project
// @route   POST /api/v1/projects/:id/tasks
// @access  Private (Project team)
export const addProjectTask = asyncHandler(async (req, res) => {
  const { title, description, status = 'todo', priority = 'medium', assignee, dueDate } = req.body;
  const project = await Project.findById(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Only project team members can manage tasks'));
  }

  project.tasks.push({
    title,
    description: description || '',
    status,
    priority,
    assignee: assignee || null,
    dueDate: dueDate || null,
    createdBy: req.user._id,
  });
  project.activity.push({ user: req.user._id, action: `created task "${title}"` });
  await project.save();

  if (assignee && assignee.toString() !== req.user._id.toString()) {
    await createNotification({
      recipient: assignee,
      type: 'collaboration',
      title: 'Task Assigned',
      message: `${req.user.username} assigned you "${title}" in ${project.title}`,
      relatedUser: req.user._id,
      relatedProject: project._id,
    });
  }

  const updated = await populateProjectFull(project._id);
  res.status(201).json(new ApiResponse(201, updated.tasks, 'Task created successfully'));
});

// @desc    Update project task
// @route   PUT /api/v1/projects/:id/tasks/:taskId
// @access  Private (Project team)
export const updateProjectTask = asyncHandler(async (req, res) => {
  const { id, taskId } = req.params;
  const { title, description, status, priority, assignee, dueDate } = req.body;

  const project = await Project.findById(id);
  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const task = project.tasks.id(taskId);
  if (!task) {
    return res.status(404).json(new ApiResponse(404, null, 'Task not found'));
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (assignee !== undefined) task.assignee = assignee || null;
  if (dueDate !== undefined) task.dueDate = dueDate || null;

  project.activity.push({ user: req.user._id, action: `updated task "${task.title}" (${task.status})` });
  await project.save();

  const updated = await populateProjectFull(project._id);
  res.status(200).json(new ApiResponse(200, updated.tasks, 'Task updated successfully'));
});

// @desc    Delete project task
// @route   DELETE /api/v1/projects/:id/tasks/:taskId
// @access  Private (Project team)
export const deleteProjectTask = asyncHandler(async (req, res) => {
  const { id, taskId } = req.params;
  const project = await Project.findById(id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const task = project.tasks.id(taskId);
  if (!task) {
    return res.status(404).json(new ApiResponse(404, null, 'Task not found'));
  }

  const title = task.title;
  task.deleteOne();
  project.activity.push({ user: req.user._id, action: `deleted task "${title}"` });
  await project.save();

  const updated = await populateProjectFull(project._id);
  res.status(200).json(new ApiResponse(200, updated.tasks, 'Task deleted successfully'));
});

// @desc    Add project milestone
// @route   POST /api/v1/projects/:id/milestones
// @access  Private (Project team)
export const addProjectMilestone = asyncHandler(async (req, res) => {
  const { title, description, dueDate, status = 'planned' } = req.body;
  const project = await Project.findById(req.params.id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Only project team members can manage milestones'));
  }

  project.milestones.push({
    title,
    description: description || '',
    dueDate: dueDate || null,
    status,
  });
  project.activity.push({ user: req.user._id, action: `added milestone "${title}"` });
  await project.save();

  res.status(201).json(new ApiResponse(201, project.milestones, 'Milestone created successfully'));
});

// @desc    Update project milestone
// @route   PUT /api/v1/projects/:id/milestones/:milestoneId
// @access  Private (Project team)
export const updateProjectMilestone = asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;
  const { title, description, dueDate, status } = req.body;
  const project = await Project.findById(id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const milestone = project.milestones.id(milestoneId);
  if (!milestone) {
    return res.status(404).json(new ApiResponse(404, null, 'Milestone not found'));
  }

  if (title !== undefined) milestone.title = title;
  if (description !== undefined) milestone.description = description;
  if (dueDate !== undefined) milestone.dueDate = dueDate || null;
  if (status !== undefined) milestone.status = status;

  project.activity.push({
    user: req.user._id,
    action: `updated milestone "${milestone.title}" (${milestone.status})`,
  });
  await project.save();

  res.status(200).json(new ApiResponse(200, project.milestones, 'Milestone updated successfully'));
});

// @desc    Delete project milestone
// @route   DELETE /api/v1/projects/:id/milestones/:milestoneId
// @access  Private (Project team)
export const deleteProjectMilestone = asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;
  const project = await Project.findById(id);

  if (!project || project.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!isTeamMember(project, req.user._id)) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const milestone = project.milestones.id(milestoneId);
  if (!milestone) {
    return res.status(404).json(new ApiResponse(404, null, 'Milestone not found'));
  }

  milestone.deleteOne();
  await project.save();

  res.status(200).json(new ApiResponse(200, project.milestones, 'Milestone deleted successfully'));
});
