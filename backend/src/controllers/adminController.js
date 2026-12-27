import User from '../models/usermodel.js';
import Post from '../models/post.model.js';
import Project from '../models/project.model.js';
import Report from '../models/report.model.js';
import Profile from '../models/profile.model.js';
import Comment from '../models/comment.model.js';
import CollaborationRequest from '../models/collaborationRequest.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';

// @desc    Get platform statistics
// @route   GET /api/v1/admin/stats
// @access  Private/Admin
export const getAdminStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    suspendedUsers,
    totalPosts,
    totalProjects,
    totalReports,
    activeUsers,
    newSignups,
    posts7d,
    projects7d,
    projectsByCategory,
    reportsByStatus,
    recentSignupDates,
    recentPostDates,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', isSuspended: true }),
    Post.countDocuments(),
    Project.countDocuments(),
    Report.countDocuments({ status: 'pending' }),
    User.countDocuments({ $or: [{ isOnline: true }, { lastSeen: { $gte: oneDayAgo } }] }),
    User.countDocuments({ role: 'user', createdAt: { $gte: sevenDaysAgo } }),
    Post.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Project.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Project.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
    ]),
    Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'user', createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Post.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const stats = {
    totalUsers,
    suspendedUsers,
    totalPosts,
    totalProjects,
    totalReports,
    activeUsers,
    newSignups,
    contentCreated: posts7d + projects7d,
    analytics: {
      projectsByCategory,
      reportsByStatus,
      dailySignups: recentSignupDates.map((d) => ({ date: d._id, count: d.count })),
      dailyPosts: recentPostDates.map((d) => ({ date: d._id, count: d.count })),
    },
  };

  res.status(200).json(new ApiResponse(200, stats, 'Admin stats fetched successfully'));
});

// @desc    Get recent platform activity for admin
// @route   GET /api/v1/admin/activity
// @access  Private/Admin
export const getAdminActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(30, parseInt(req.query.limit, 10) || 10);

  const [recentUsers, recentPosts, recentProjects, recentReports] = await Promise.all([
    User.find({ role: 'user' }).select('username createdAt').sort({ createdAt: -1 }).limit(5),
    Post.find().populate('author', 'username').select('content createdAt author').sort({ createdAt: -1 }).limit(5),
    Project.find().populate('owner', 'username').select('title createdAt owner').sort({ createdAt: -1 }).limit(5),
    Report.find().populate('reporter', 'username').select('reason status createdAt reporter').sort({ createdAt: -1 }).limit(5),
  ]);

  const activities = [
    ...recentUsers.map((u) => ({
      type: 'user',
      user: u.username,
      action: 'registered a new account',
      date: u.createdAt,
    })),
    ...recentPosts.map((p) => ({
      type: 'post',
      user: p.author?.username || 'Unknown',
      action: `published a post: "${p.content.slice(0, 50)}"`,
      date: p.createdAt,
    })),
    ...recentProjects.map((pr) => ({
      type: 'project',
      user: pr.owner?.username || 'Unknown',
      action: `created project "${pr.title}"`,
      date: pr.createdAt,
    })),
    ...recentReports.map((r) => ({
      type: 'report',
      user: r.reporter?.username || 'Unknown',
      action: `submitted a ${r.status} report (${r.reason})`,
      date: r.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);

  res.status(200).json(new ApiResponse(200, activities, 'Admin activity fetched successfully'));
});

// @desc    Get all users (admin view)
// @route   GET /api/v1/admin/users
// @access  Private/Admin
export const getAllUsersAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const { search } = req.query;

  const filter = { role: 'user' };
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ username: regex }, { email: regex }];
  }

  const total = await User.countDocuments(filter);
  const users = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const profiles = await Profile.find({ user: { $in: users.map((u) => u._id) } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const usersWithProfiles = users.map((u) => ({
    ...u.toObject(),
    profile: profileMap.get(u._id.toString()) || null,
  }));

  res.status(200).json(
    new ApiResponse(200, { users: usersWithProfiles, total, page, limit }, 'Users fetched successfully')
  );
});

// @desc    Suspend user
// @route   PUT /api/v1/admin/users/:id/suspend
// @access  Private/Admin
export const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user.role === 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Cannot suspend admin'));
  }

  user.isSuspended = true;
  user.isVerified = false;
  user.suspendedReason = req.body?.reason || 'Suspended by administrator';
  await user.save();

  res.status(200).json(new ApiResponse(200, { userId: user._id, isSuspended: true }, 'User suspended successfully'));
});

// @desc    Activate user
// @route   PUT /api/v1/admin/users/:id/activate
// @access  Private/Admin
export const activateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  user.isSuspended = false;
  user.isVerified = true;
  user.suspendedReason = '';
  await user.save();

  res.status(200).json(new ApiResponse(200, { userId: user._id, isSuspended: false }, 'User activated successfully'));
});

// @desc    Delete user (admin)
// @route   DELETE /api/v1/admin/users/:id
// @access  Private/Admin
export const deleteUserAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user.role === 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Cannot delete admin'));
  }

  await Promise.all([
    Profile.findOneAndDelete({ user: user._id }),
    Post.deleteMany({ author: user._id }),
    Comment.deleteMany({ author: user._id }),
    Project.deleteMany({ owner: user._id }),
    CollaborationRequest.deleteMany({ requester: user._id }),
    user.deleteOne(),
  ]);

  res.status(200).json(new ApiResponse(200, null, 'User deleted successfully'));
});

// @desc    Get all reports
// @route   GET /api/v1/admin/reports
// @access  Private/Admin
export const getAllReports = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const { status } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const total = await Report.countDocuments(filter);
  const reports = await Report.find(filter)
    .populate('reporter', 'username email')
    .populate('reportedUser', 'username email')
    .populate('reportedPost', 'content')
    .populate('reportedProject', 'title')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(200, { reports, total, page, limit }, 'Reports fetched successfully')
  );
});

// @desc    Resolve report
// @route   PUT /api/v1/admin/reports/:id/resolve
// @access  Private/Admin
export const resolveReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    return res.status(404).json(new ApiResponse(404, null, 'Report not found'));
  }

  report.status = 'resolved';
  await report.save();

  res.status(200).json(new ApiResponse(200, report, 'Report resolved successfully'));
});

// @desc    Dismiss report
// @route   PUT /api/v1/admin/reports/:id/dismiss
// @access  Private/Admin
export const dismissReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    return res.status(404).json(new ApiResponse(404, null, 'Report not found'));
  }

  report.status = 'dismissed';
  await report.save();

  res.status(200).json(new ApiResponse(200, report, 'Report dismissed successfully'));
});

// @desc    Get all posts (admin view)
// @route   GET /api/v1/admin/posts
// @access  Private/Admin
export const getAllPostsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const total = await Post.countDocuments();
  const posts = await Post.find()
    .populate('author', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(200, { posts, total, page, limit }, 'Posts fetched successfully')
  );
});

// @desc    Delete post (admin)
// @route   DELETE /api/v1/admin/posts/:id
// @access  Private/Admin
export const deletePostAdmin = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Post deleted successfully'));
});

// @desc    Get all projects (admin view)
// @route   GET /api/v1/admin/projects
// @access  Private/Admin
export const getAllProjectsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const total = await Project.countDocuments();
  const projects = await Project.find()
    .populate('owner', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(200, { projects, total, page, limit }, 'Projects fetched successfully')
  );
});

// @desc    Delete project (admin)
// @route   DELETE /api/v1/admin/projects/:id
// @access  Private/Admin
export const deleteProjectAdmin = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  await CollaborationRequest.deleteMany({ project: project._id });
  await project.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Project deleted successfully'));
});
