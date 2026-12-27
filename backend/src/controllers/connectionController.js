import Connection from '../models/connection.model.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import Project from '../models/project.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';
import { escapeRegex } from '../utils/sanitize.js';

const attachProfilesToUsers = async (users) => {
  const ids = users.filter(Boolean).map((u) => u._id || u);
  const profiles = await Profile.find({ user: { $in: ids } }).select('user fullName avatar location skills bio');
  return new Map(profiles.map((p) => [p.user.toString(), p]));
};

// @desc    Get my connections
// @route   GET /api/v1/connections
// @access  Private
export const getMyConnections = asyncHandler(async (req, res) => {
  const connections = await Connection.find({
    $or: [
      { requester: req.user._id, status: 'accepted' },
      { receiver: req.user._id, status: 'accepted' },
    ],
  })
    .populate('requester', 'username email isOnline lastSeen')
    .populate('receiver', 'username email isOnline lastSeen')
    .sort({ updatedAt: -1 });

  const allUsers = connections.flatMap((c) => [c.requester, c.receiver]);
  const profileMap = await attachProfilesToUsers(allUsers);

  const enriched = connections.map((c) => {
    const obj = c.toObject();
    if (obj.requester) {
      obj.requester.profile = profileMap.get(obj.requester._id.toString()) || null;
    }
    if (obj.receiver) {
      obj.receiver.profile = profileMap.get(obj.receiver._id.toString()) || null;
    }
    return obj;
  });

  res.status(200).json(new ApiResponse(200, enriched, 'Connections fetched successfully'));
});

// @desc    Get pending connection requests (received & sent)
// @route   GET /api/v1/connections/requests
// @access  Private
export const getPendingRequests = asyncHandler(async (req, res) => {
  const { type = 'received' } = req.query;

  const filter =
    type === 'sent'
      ? { requester: req.user._id, status: 'pending' }
      : { receiver: req.user._id, status: 'pending' };

  const requests = await Connection.find(filter)
    .populate('requester', 'username email')
    .populate('receiver', 'username email')
    .sort({ createdAt: -1 });

  const allUsers = requests.flatMap((r) => [r.requester, r.receiver]);
  const profileMap = await attachProfilesToUsers(allUsers);

  const enriched = requests.map((r) => {
    const obj = r.toObject();
    if (obj.requester) {
      obj.requester.profile = profileMap.get(obj.requester._id.toString()) || null;
    }
    if (obj.receiver) {
      obj.receiver.profile = profileMap.get(obj.receiver._id.toString()) || null;
    }
    return obj;
  });

  res.status(200).json(new ApiResponse(200, enriched, 'Pending requests fetched successfully'));
});

// @desc    Send connection request
// @route   POST /api/v1/connections/:userId/request
// @access  Private
export const sendConnectionRequest = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const targetUser = await User.findById(userId);
  if (!targetUser || targetUser.isSuspended) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (userId === req.user._id.toString()) {
    return res.status(400).json(new ApiResponse(400, null, 'Cannot send request to yourself'));
  }

  const existingConnection = await Connection.findOne({
    $or: [
      { requester: req.user._id, receiver: userId },
      { requester: userId, receiver: req.user._id },
    ],
  });

  let connectionDoc;
  if (existingConnection) {
    if (existingConnection.status === 'pending') {
      return res.status(400).json(new ApiResponse(400, null, 'Connection request already pending'));
    }
    if (existingConnection.status === 'accepted') {
      return res.status(400).json(new ApiResponse(400, null, 'Already connected'));
    }
    existingConnection.status = 'pending';
    existingConnection.requester = req.user._id;
    existingConnection.receiver = userId;
    connectionDoc = await existingConnection.save();
  } else {
    connectionDoc = await Connection.create({
      requester: req.user._id,
      receiver: userId,
      status: 'pending',
    });
  }

  await createNotification({
    recipient: userId,
    type: 'connection',
    title: 'New Connection Request',
    message: `${req.user.username} wants to connect with you`,
    relatedUser: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, connectionDoc, 'Connection request sent'));
});

// @desc    Cancel sent connection request
// @route   DELETE /api/v1/connections/:requestId/cancel
// @access  Private
export const cancelConnectionRequest = asyncHandler(async (req, res) => {
  const connection = await Connection.findById(req.params.requestId);

  if (!connection) {
    return res.status(404).json(new ApiResponse(404, null, 'Connection request not found'));
  }

  if (connection.requester.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to cancel this request'));
  }

  if (connection.status !== 'pending') {
    return res.status(400).json(new ApiResponse(400, null, 'Only pending requests can be cancelled'));
  }

  await connection.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Connection request cancelled'));
});

// @desc    Accept connection request
// @route   PUT /api/v1/connections/:requestId/accept
// @access  Private
export const acceptConnectionRequest = asyncHandler(async (req, res) => {
  const connection = await Connection.findById(req.params.requestId);

  if (!connection) {
    return res.status(404).json(new ApiResponse(404, null, 'Connection request not found'));
  }

  if (connection.receiver.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  connection.status = 'accepted';
  await connection.save();

  await createNotification({
    recipient: connection.requester,
    type: 'connection',
    title: 'Connection Accepted',
    message: `${req.user.username} accepted your connection request`,
    relatedUser: req.user._id,
  });

  res.status(200).json(new ApiResponse(200, connection, 'Connection request accepted'));
});

// @desc    Reject connection request
// @route   PUT /api/v1/connections/:requestId/reject
// @access  Private
export const rejectConnectionRequest = asyncHandler(async (req, res) => {
  const connection = await Connection.findById(req.params.requestId);

  if (!connection) {
    return res.status(404).json(new ApiResponse(404, null, 'Connection request not found'));
  }

  if (connection.receiver.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  connection.status = 'rejected';
  await connection.save();

  res.status(200).json(new ApiResponse(200, connection, 'Connection request rejected'));
});

// @desc    Remove connection
// @route   DELETE /api/v1/connections/:userId
// @access  Private
export const removeConnection = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const connection = await Connection.findOne({
    $or: [
      { requester: req.user._id, receiver: userId },
      { requester: userId, receiver: req.user._id },
    ],
    status: 'accepted',
  });

  if (!connection) {
    return res.status(404).json(new ApiResponse(404, null, 'Connection not found'));
  }

  await connection.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Connection removed'));
});

// @desc    Discover developers by name, username, skills, location, experience
// @route   GET /api/v1/connections/discover
// @access  Private
export const discoverDevelopers = asyncHandler(async (req, res) => {
  const { search, skills, location, experience, page = 1, limit = 12 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const activeUsers = await User.find({
    _id: { $ne: req.user._id },
    isSuspended: { $ne: true },
  }).select('_id username email role isOnline lastSeen createdAt');

  const activeUserIds = activeUsers.map((u) => u._id);
  const filter = { user: { $in: activeUserIds } };

  if (skills) {
    const skillArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => new RegExp(escapeRegex(s), 'i'));
    if (skillArray.length > 0) {
      filter.skills = { $in: skillArray };
    }
  }

  if (location && location.trim()) {
    filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const matchingUserIds = activeUsers
      .filter((u) => regex.test(u.username) || regex.test(u.email))
      .map((u) => u._id);

    filter.$or = [
      { fullName: regex },
      { bio: regex },
      { skills: regex },
      ...(matchingUserIds.length > 0 ? [{ user: { $in: matchingUserIds } }] : []),
    ];
  }

  if (experience === 'experienced') {
    filter['experience.0'] = { $exists: true };
  } else if (experience === 'entry') {
    filter['experience.0'] = { $exists: false };
  } else if (experience && experience.trim() && experience !== 'all') {
    const expRegex = new RegExp(escapeRegex(experience.trim()), 'i');
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ 'experience.title': expRegex }, { 'experience.company': expRegex }] },
    ];
  }

  const total = await Profile.countDocuments(filter);
  const profiles = await Profile.find(filter)
    .populate('user', 'username email role isOnline lastSeen createdAt')
    .sort({ updatedAt: -1 })
    .skip(skip)
    .limit(limitNum);

  // Attach connection status with current user
  const targetIds = profiles.map((p) => p.user?._id).filter(Boolean);
  const myConns = await Connection.find({
    $or: [
      { requester: req.user._id, receiver: { $in: targetIds } },
      { receiver: req.user._id, requester: { $in: targetIds } },
    ],
  });

  const connMap = new Map();
  for (const c of myConns) {
    const otherId =
      c.requester.toString() === req.user._id.toString()
        ? c.receiver.toString()
        : c.requester.toString();
    let status = 'none';
    if (c.status === 'accepted') status = 'connected';
    else if (c.status === 'pending') {
      status = c.requester.toString() === req.user._id.toString() ? 'pending_sent' : 'pending_received';
    }
    connMap.set(otherId, { status, connectionId: c._id });
  }

  // Also fetch project counts for displayed developers
  const projectCounts = await Project.aggregate([
    { $match: { owner: { $in: targetIds } } },
    { $group: { _id: '$owner', count: { $sum: 1 } } },
  ]);
  const projectCountMap = new Map(projectCounts.map((p) => [p._id.toString(), p.count]));

  const enrichedProfiles = profiles.map((p) => {
    const uid = p.user?._id?.toString();
    const connInfo = connMap.get(uid) || { status: 'none', connectionId: null };
    return {
      ...p.toObject(),
      connectionStatus: connInfo.status,
      connectionId: connInfo.connectionId,
      projectsCount: projectCountMap.get(uid) || 0,
    };
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        profiles: enrichedProfiles,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      'Developers discovered'
    )
  );
});
