import CollaborationRequest from '../models/collaborationRequest.model.js';
import Project from '../models/project.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

// @desc    Get my collaboration requests & project invitations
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
    .populate('invitedBy', 'username email')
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
    type: 'join_request',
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

// @desc    Invite a developer to join project (owner only)
// @route   POST /api/v1/collaborations/:projectId/invite
// @access  Private
export const inviteCollaborator = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { userId, role = 'Contributor', message = '' } = req.body;

  if (!userId) {
    return res.status(400).json(new ApiResponse(400, null, 'Developer userId is required'));
  }

  const [project, targetUser] = await Promise.all([
    Project.findById(projectId),
    User.findById(userId),
  ]);

  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }
  if (!targetUser || targetUser.isSuspended) {
    return res.status(404).json(new ApiResponse(404, null, 'Developer not found'));
  }
  if (project.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Only project owner can invite collaborators'));
  }
  if (project.members.some((m) => m.toString() === userId.toString())) {
    return res.status(400).json(new ApiResponse(400, null, 'Developer is already a project member'));
  }

  const existingPending = await CollaborationRequest.findOne({
    project: projectId,
    requester: userId,
    status: 'pending',
  });
  if (existingPending) {
    return res.status(400).json(new ApiResponse(400, null, 'An invitation or join request is already pending'));
  }

  const invitation = await CollaborationRequest.create({
    project: projectId,
    requester: userId,
    invitedBy: req.user._id,
    type: 'invitation',
    message: message.trim(),
    role: role.trim() || 'Contributor',
  });

  await createNotification({
    recipient: userId,
    type: 'collaboration',
    title: 'Project Invitation',
    message: `${req.user.username} invited you to join ${project.title} as ${invitation.role}`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const populated = await CollaborationRequest.findById(invitation._id)
    .populate('project', 'title description owner')
    .populate('requester', 'username email')
    .populate('invitedBy', 'username email');

  res.status(201).json(new ApiResponse(201, populated, 'Invitation sent successfully'));
});

// @desc    Accept collaboration request or invitation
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

  const isInvitation = request.type === 'invitation';
  const authorized = isInvitation
    ? request.requester.toString() === req.user._id.toString()
    : project.owner.toString() === req.user._id.toString();

  if (!authorized) {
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
    recipient: isInvitation ? project.owner : request.requester,
    type: 'collaboration',
    title: isInvitation ? 'Invitation Accepted' : 'Collaboration Request Accepted',
    message: isInvitation
      ? `${req.user.username} accepted your invitation to join ${project.title}`
      : `Your request to join ${project.title} was accepted`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const updatedRequest = await CollaborationRequest.findById(request._id)
    .populate('project', 'title description owner')
    .populate('requester', 'username email')
    .populate('invitedBy', 'username email');

  res.status(200).json(new ApiResponse(200, updatedRequest, 'Collaboration request accepted'));
});

// @desc    Reject collaboration request or invitation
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

  const isInvitation = request.type === 'invitation';
  const authorized = isInvitation
    ? request.requester.toString() === req.user._id.toString()
    : project.owner.toString() === req.user._id.toString();

  if (!authorized) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  request.status = 'rejected';
  await request.save();

  await createNotification({
    recipient: isInvitation ? project.owner : request.requester,
    type: 'collaboration',
    title: isInvitation ? 'Invitation Declined' : 'Collaboration Request Rejected',
    message: isInvitation
      ? `${req.user.username} declined the invitation to ${project.title}`
      : `Your request to join ${project.title} was declined`,
    relatedUser: req.user._id,
    relatedProject: project._id,
  });

  const updatedRequest = await CollaborationRequest.findById(request._id)
    .populate('project', 'title description owner')
    .populate('requester', 'username email')
    .populate('invitedBy', 'username email');

  res.status(200).json(new ApiResponse(200, updatedRequest, 'Collaboration request rejected'));
});
