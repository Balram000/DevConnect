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

  const iBlocked = (req.user.blockedUsers || []).some((id) => id.toString() === userId);
  const theyBlocked = (targetUser.blockedUsers || []).some((id) => id.toString() === req.user._id.toString());
  if (iBlocked || theyBlocked) {
    return res.status(403).json(new ApiResponse(403, null, 'Cannot send connection request to this user'));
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

// @desc    Discover developers by name, username, skills, technology, location, experience
// @route   GET /api/v1/connections/discover
// @access  Private
export const discoverDevelopers = asyncHandler(async (req, res) => {
  const { search, skills, tech, location, experience, page = 1, limit = 12 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const blockedIds = (req.user.blockedUsers || []).map((id) => id);

  const profileMatch = {};
  const combinedSkills = [skills, tech].filter(Boolean).join(',');
  if (combinedSkills) {
    const skillArray = combinedSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => new RegExp(escapeRegex(s), 'i'));
    if (skillArray.length > 0) {
      profileMatch.skills = { $in: skillArray };
    }
  }

  if (location && location.trim()) {
    profileMatch.location = new RegExp(escapeRegex(location.trim()), 'i');
  }

  if (experience === 'experienced') {
    profileMatch['experience.0'] = { $exists: true };
  } else if (experience === 'entry') {
    profileMatch['experience.0'] = { $exists: false };
  } else if (experience && experience.trim() && experience !== 'all') {
    const expRegex = new RegExp(escapeRegex(experience.trim()), 'i');
    profileMatch.$and = [
      ...(profileMatch.$and || []),
      { $or: [{ 'experience.title': expRegex }, { 'experience.company': expRegex }] },
    ];
  }

  const pipeline = [
    ...(Object.keys(profileMatch).length > 0 ? [{ $match: profileMatch }] : []),
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $match: {
        'user._id': { $ne: req.user._id, $nin: blockedIds },
        'user.isSuspended': { $ne: true },
        'user.blockedUsers': { $ne: req.user._id },
      },
    },
  ];

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    pipeline.push({
      $match: {
        $or: [
          { fullName: regex },
          { bio: regex },
          { skills: regex },
          { 'user.username': regex },
        ],
      },
    });
  }

  pipeline.push(
    {
      $project: {
        'user.password': 0,
        'user.emailVerificationToken': 0,
        'user.resetPasswordToken': 0,
        'user.resetPasswordExpire': 0,
        'user.blockedUsers': 0,
      },
    },
    { $sort: { updatedAt: -1 } },
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [{ $skip: skip }, { $limit: limitNum }],
      },
    }
  );

  const [aggResult] = await Profile.aggregate(pipeline);
  const total = aggResult?.metadata?.[0]?.total || 0;
  const profiles = aggResult?.data || [];

  const myProfile = await Profile.findOne({ user: req.user._id }).select('skills');
  const mySkillsLower = new Set((myProfile?.skills || []).map((s) => s.toLowerCase()));

  // Attach connection status with current user
  const targetIds = profiles.map((p) => p.user?._id).filter(Boolean);
  const [myConns, projectCounts] = await Promise.all([
    Connection.find({
      $or: [
        { requester: req.user._id, receiver: { $in: targetIds } },
        { receiver: req.user._id, requester: { $in: targetIds } },
      ],
    }),
    Project.aggregate([
      { $match: { owner: { $in: targetIds } } },
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]),
  ]);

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

  const projectCountMap = new Map(projectCounts.map((p) => [p._id.toString(), p.count]));

  const enrichedProfiles = profiles.map((p) => {
    const uid = p.user?._id?.toString();
    const connInfo = connMap.get(uid) || { status: 'none', connectionId: null };
    const sharedSkills = (p.skills || []).filter((s) => mySkillsLower.has(s.toLowerCase()));
    const matchPercent =
      mySkillsLower.size > 0
        ? Math.min(100, Math.round((sharedSkills.length / Math.max(mySkillsLower.size, 1)) * 100))
        : 0;

    return {
      ...p,
      connectionStatus: connInfo.status,
      connectionId: connInfo.connectionId,
      projectsCount: projectCountMap.get(uid) || 0,
      sharedSkills,
      matchPercent,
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
