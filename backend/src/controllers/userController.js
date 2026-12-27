import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import Connection from '../models/connection.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginateResults } from '../utils/pagination.js';
import { escapeRegex } from '../utils/sanitize.js';

// @desc    Get all users with pagination and filters
// @route   GET /api/v1/users
// @access  Private
export const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, skills } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const andConditions = [
    { role: 'user', isSuspended: { $ne: true } },
    ...(req.user.blockedUsers?.length ? [{ _id: { $nin: req.user.blockedUsers } }] : []),
  ];

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const matchingProfiles = await Profile.find({ fullName: regex }).select('user');
    const profileUserIds = matchingProfiles.map((p) => p.user);

    andConditions.push({
      $or: [
        { username: regex },
        { email: regex },
        ...(profileUserIds.length > 0 ? [{ _id: { $in: profileUserIds } }] : []),
      ],
    });
  }

  if (skills) {
    const skillArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i'));

    if (skillArray.length > 0) {
      const skilledProfiles = await Profile.find({ skills: { $in: skillArray } }).select('user');
      const skilledUserIds = skilledProfiles.map((p) => p.user);
      andConditions.push({ _id: { $in: skilledUserIds } });
    }
  }

  const userFilter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

  const total = await User.countDocuments(userFilter);
  const users = await User.find(userFilter)
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const userIds = users.map((u) => u._id);
  const profiles = await Profile.find({ user: { $in: userIds } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const usersWithProfiles = users.map((user) => ({
    ...user.toObject(),
    profile: profileMap.get(user._id.toString()) || null,
  }));

  const result = paginateResults(usersWithProfiles, parseInt(page, 10) || 1, limitNum, total);

  res.status(200).json(new ApiResponse(200, result, 'Users fetched successfully'));
});

// @desc    Get user by ID
// @route   GET /api/v1/users/:id
// @access  Private
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  const profile = await Profile.findOne({ user: user._id });

  res.status(200).json(
    new ApiResponse(200, {
      user: { ...user.toObject(), profile },
    })
  );
});

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private
export const updateUser = asyncHandler(async (req, res) => {
  const { username, email } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (username && username !== user.username) {
    const cleanUsername = username.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
      return res.status(400).json(new ApiResponse(400, null, 'Username must be 3-20 characters (letters, numbers, underscores)'));
    }
    const existingUser = await User.findOne({ username: cleanUsername });
    if (existingUser) {
      return res.status(400).json(new ApiResponse(400, null, 'Username already taken'));
    }
    user.username = cleanUsername;
  }

  if (email && email.toLowerCase() !== user.email) {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json(new ApiResponse(400, null, 'Invalid email format'));
    }
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json(new ApiResponse(400, null, 'Email already taken'));
    }
    user.email = cleanEmail;
    user.isEmailVerified = false;
  }

  await user.save();

  res.status(200).json(new ApiResponse(200, { user }, 'User updated successfully'));
});

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  await Profile.findOneAndDelete({ user: user._id });
  await user.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'User deleted successfully'));
});

// @desc    Search users
// @route   GET /api/v1/users/search
// @access  Private
export const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || !q.trim()) {
    return res.status(400).json(new ApiResponse(400, null, 'Search query is required'));
  }

  const regex = new RegExp(escapeRegex(q.trim()), 'i');
  const matchingProfiles = await Profile.find({ fullName: regex }).select('user');
  const profileUserIds = matchingProfiles.map((p) => p.user);

  const users = await User.find({
    _id: { $ne: req.user._id },
    isSuspended: { $ne: true },
    $or: [
      { username: regex },
      { email: regex },
      ...(profileUserIds.length > 0 ? [{ _id: { $in: profileUserIds } }] : []),
    ],
  })
    .select('-password')
    .limit(20);

  const profiles = await Profile.find({ user: { $in: users.map((u) => u._id) } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const enrichedUsers = users.map((u) => ({
    ...u.toObject(),
    profile: profileMap.get(u._id.toString()) || null,
  }));

  res.status(200).json(new ApiResponse(200, { users: enrichedUsers }, 'Search results'));
});

// @desc    Get blocked users list
// @route   GET /api/v1/users/blocked
// @access  Private
export const getBlockedUsers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('blockedUsers', 'username email');
  const blocked = user?.blockedUsers || [];
  const profiles = await Profile.find({ user: { $in: blocked.map((b) => b._id) } }).select('user fullName avatar');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const result = blocked.map((b) => ({
    ...b.toObject(),
    profile: profileMap.get(b._id.toString()) || null,
  }));

  res.status(200).json(new ApiResponse(200, result, 'Blocked users fetched'));
});

// @desc    Block a user
// @route   POST /api/v1/users/:id/block
// @access  Private
export const blockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user._id.toString()) {
    return res.status(400).json(new ApiResponse(400, null, 'You cannot block yourself'));
  }

  const targetUser = await User.findById(targetId);
  if (!targetUser) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  await Promise.all([
    User.findByIdAndUpdate(req.user._id, { $addToSet: { blockedUsers: targetId } }),
    Connection.deleteMany({
      $or: [
        { requester: req.user._id, receiver: targetId },
        { requester: targetId, receiver: req.user._id },
      ],
    }),
  ]);

  res.status(200).json(new ApiResponse(200, { blockedUserId: targetId }, 'User blocked successfully'));
});

// @desc    Unblock a user
// @route   DELETE /api/v1/users/:id/block
// @access  Private
export const unblockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  await User.findByIdAndUpdate(req.user._id, { $pull: { blockedUsers: targetId } });
  res.status(200).json(new ApiResponse(200, { unblockedUserId: targetId }, 'User unblocked successfully'));
});
