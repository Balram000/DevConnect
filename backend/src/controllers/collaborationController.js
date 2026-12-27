import CollaborationRequest from '../models/collaborationRequest.model.js';
import Project from '../models/project.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

// @desc    Get my collaboration requests
// @route   GET /api/v1/collaborations
// @access  Private
export const getMyCollaborationRequests = asyncHandler(async (req, res) => {
  const ownedProjectIds = await Project.find({ owner: req.user._id }).distinct('_id');

  const requests = await CollaborationRequest.find({
    $or: [
      { requester: req.user._id },
      { project: { $in: ownedProjectIds } },
    ],
  })
    .populate('project', 'title description owner')
    .populate('requester', 'username email')
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, requests, 'Collaboration requests fetched successfully'));
});

// @desc    Request to join project
// @route   POST /api/v1/collaborations/:projectId/request
// @access  Private
export const requestCollaboration = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { message, role } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.members.some((m) => m.toString() === req.user._id.toString())) {
    return res.status(400).json(new ApiResponse(400, null, 'Already a member of this project'));
  }

  const existingRequest = await CollaborationRequest.findOne({
    project: projectId,
    requester: req.user._id,
    status: 'pending',
  });

  if (existingRequest) {
    return res.status(400).json(new ApiResponse(400, null, 'Request already pending'));
  }

  const request = await CollaborationRequest.create({
    project: projectId,
    requester: req.user._id,
    message: message || '',
    role: role || 'Contributor',
  });

  await createNotification({
    recipient: project.owner,
    type: 'collaboration',
    title: 'New Collaboration Request',
    message: `${req.user.username} wants to join your project: ${project.title}`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const populatedRequest = await CollaborationRequest.findById(request._id)
    .populate('project', 'title description')
    .populate('requester', 'username email');

  res.status(201).json(new ApiResponse(201, populatedRequest, 'Collaboration request sent'));
});

// @desc    Accept collaboration request
// @route   PUT /api/v1/collaborations/:requestId/accept
// @access  Private
export const acceptCollaboration = asyncHandler(async (req, res) => {
  const request = await CollaborationRequest.findById(req.params.requestId);

  if (!request) {
    return res.status(404).json(new ApiResponse(404, null, 'Request not found'));
  }

  const project = await Project.findById(request.project);
  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  request.status = 'accepted';
  await request.save();

  if (!project.members.some((m) => m.toString() === request.requester.toString())) {
    project.members.push(request.requester);
    project.memberRoles.push({ user: request.requester, role: request.role || 'Contributor' });
    project.activity.push({
      user: request.requester,
      action: `joined the project as ${request.role || 'Contributor'}`,
    });
    await project.save();
  }

  await createNotification({
    recipient: request.requester,
    type: 'collaboration',
    title: 'Collaboration Request Accepted',
    message: `Your request to join ${project.title} was accepted`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const updatedRequest = await CollaborationRequest.findById(request._id)
    .populate('project', 'title description')
    .populate('requester', 'username email');

  res.status(200).json(new ApiResponse(200, updatedRequest, 'Collaboration request accepted'));
});

// @desc    Reject collaboration request
// @route   PUT /api/v1/collaborations/:requestId/reject
// @access  Private
export const rejectCollaboration = asyncHandler(async (req, res) => {
  const request = await CollaborationRequest.findById(req.params.requestId);

  if (!request) {
    return res.status(404).json(new ApiResponse(404, null, 'Request not found'));
  }

  const project = await Project.findById(request.project);
  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  request.status = 'rejected';
  await request.save();

  await createNotification({
    recipient: request.requester,
    type: 'collaboration',
    title: 'Collaboration Request Rejected',
    message: `Your request to join ${project.title} was declined`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const updatedRequest = await CollaborationRequest.findById(request._id)
    .populate('project', 'title description')
    .populate('requester', 'username email');

  res.status(200).json(new ApiResponse(200, updatedRequest, 'Collaboration request rejected'));
});
