import User from '../models/usermodel.js';
import Post from '../models/post.model.js';
import Project from '../models/project.model.js';
import Report from '../models/report.model.js';
import Profile from '../models/profile.model.js';
import Comment from '../models/comment.model.js';
import Connection from '../models/connection.model.js';
import CollaborationRequest from '../models/collaborationRequest.model.js';
import AuditLog from '../models/auditLog.model.js';
import PlatformSetting from '../models/platformSetting.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';
import { recordAdminAudit } from '../services/auditService.js';

const computeGrowthPct = (current, previous) => {
  if (!previous || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

const fillDailySeries = (rows, daysCount) => {
  const map = new Map(rows.map((r) => [r._id, r.count]));
  const result = [];
  const today = new Date();
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: map.get(key) || 0 });
  }
  return result;
};

// @desc    Get platform statistics & Recharts time-series analytics
// @route   GET /api/v1/admin/stats
// @access  Private/Admin
export const getAdminStats = asyncHandler(async (req, res) => {
  const rangeDays = req.query.range === '30d' ? 30 : 7;
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const currentWindowStart = new Date(now.getTime() - rangeDays * 24 * 60 * 60 * 1000);
  const prevWindowStart = new Date(now.getTime() - rangeDays * 2 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    totalAdmins,
    suspendedUsers,
    totalPosts,
    totalProjects,
    totalComments,
    totalReports,
    underReviewReports,
    activeUsers,
    newSignups,
    prevSignups,
    postsCurrentWindow,
    postsPrevWindow,
    projectsCurrentWindow,
    projectsPrevWindow,
    projectsByCategory,
    reportsByStatus,
    dailySignupsRaw,
    dailyPostsRaw,
    dailyProjectsRaw,
    dailyCommentsRaw,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isSuspended: true }),
    Post.countDocuments({ isRemoved: { $ne: true } }),
    Project.countDocuments({ isRemoved: { $ne: true } }),
    Comment.countDocuments({ isRemoved: { $ne: true } }),
    Report.countDocuments({ status: 'pending' }),
    Report.countDocuments({ status: 'under_review' }),
    User.countDocuments({
      isSuspended: { $ne: true },
      $or: [{ isOnline: true }, { lastSeen: { $gte: oneDayAgo } }],
    }),
    User.countDocuments({ role: 'user', createdAt: { $gte: currentWindowStart } }),
    User.countDocuments({ role: 'user', createdAt: { $gte: prevWindowStart, $lt: currentWindowStart } }),
    Post.countDocuments({ isRemoved: { $ne: true }, createdAt: { $gte: currentWindowStart } }),
    Post.countDocuments({
      isRemoved: { $ne: true },
      createdAt: { $gte: prevWindowStart, $lt: currentWindowStart },
    }),
    Project.countDocuments({ isRemoved: { $ne: true }, createdAt: { $gte: currentWindowStart } }),
    Project.countDocuments({
      isRemoved: { $ne: true },
      createdAt: { $gte: prevWindowStart, $lt: currentWindowStart },
    }),
    Project.aggregate([
      { $match: { isRemoved: { $ne: true } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
    ]),
    Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'user', createdAt: { $gte: currentWindowStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Post.aggregate([
      { $match: { isRemoved: { $ne: true }, createdAt: { $gte: currentWindowStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Project.aggregate([
      { $match: { isRemoved: { $ne: true }, createdAt: { $gte: currentWindowStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Comment.aggregate([
      { $match: { isRemoved: { $ne: true }, createdAt: { $gte: currentWindowStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const dailySignups = fillDailySeries(dailySignupsRaw, rangeDays);
  const dailyPosts = fillDailySeries(dailyPostsRaw, rangeDays);
  const dailyProjects = fillDailySeries(dailyProjectsRaw, rangeDays);
  const dailyComments = fillDailySeries(dailyCommentsRaw, rangeDays);

  const engagementTrends = dailyPosts.map((p, idx) => ({
    date: p.date,
    posts: p.count,
    comments: dailyComments[idx]?.count || 0,
    projects: dailyProjects[idx]?.count || 0,
    signups: dailySignups[idx]?.count || 0,
  }));

  const stats = {
    totalUsers,
    totalAdmins,
    suspendedUsers,
    totalPosts,
    totalProjects,
    totalComments,
    totalReports,
    underReviewReports,
    activeUsers,
    newSignups,
    contentCreated: postsCurrentWindow + projectsCurrentWindow,
    rangeDays,
    growth: {
      usersPct: computeGrowthPct(newSignups, prevSignups),
      postsPct: computeGrowthPct(postsCurrentWindow, postsPrevWindow),
      projectsPct: computeGrowthPct(projectsCurrentWindow, projectsPrevWindow),
    },
    analytics: {
      projectsByCategory,
      reportsByStatus,
      dailySignups,
      dailyPosts,
      dailyProjects,
      engagementTrends,
    },
  };

  res.status(200).json(new ApiResponse(200, stats, 'Admin stats fetched successfully'));
});

// @desc    Get recent platform activity & admin audit actions
// @route   GET /api/v1/admin/activity
// @access  Private/Admin
export const getAdminActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(30, parseInt(req.query.limit, 10) || 12);

  const [recentUsers, recentPosts, recentProjects, recentReports, recentAudit] = await Promise.all([
    User.find({ role: 'user' }).select('username createdAt').sort({ createdAt: -1 }).limit(5),
    Post.find().populate('author', 'username').select('content createdAt author').sort({ createdAt: -1 }).limit(5),
    Project.find().populate('owner', 'username').select('title createdAt owner').sort({ createdAt: -1 }).limit(5),
    Report.find().populate('reporter', 'username').select('reason status createdAt reporter').sort({ createdAt: -1 }).limit(5),
    AuditLog.find().populate('admin', 'username').sort({ createdAt: -1 }).limit(8),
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
    ...recentAudit.map((a) => ({
      type: 'audit',
      user: a.admin?.username || 'Admin',
      action: a.summary,
      date: a.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);

  res.status(200).json(new ApiResponse(200, activities, 'Admin activity fetched successfully'));
});

// @desc    Get all users (paginated, search, role, status, sort)
// @route   GET /api/v1/admin/users
// @access  Private/Admin
export const getAllUsersAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { search, role = 'all', status = 'all', sort = 'newest' } = req.query;

  const filter = {};
  if (role === 'user' || role === 'admin') {
    filter.role = role;
  }
  if (status === 'active') {
    filter.isSuspended = { $ne: true };
  } else if (status === 'suspended') {
    filter.isSuspended = true;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const matchingProfileUsers = await Profile.find({ fullName: regex }).distinct('user');
    filter.$or = [{ username: regex }, { email: regex }, { _id: { $in: matchingProfileUsers } }];
  }

  const sortOrder =
    sort === 'oldest' ? { createdAt: 1 } : sort === 'username' ? { username: 1 } : { createdAt: -1 };

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).select('-password').sort(sortOrder).skip(skip).limit(limit),
  ]);

  const profiles = await Profile.find({ user: { $in: users.map((u) => u._id) } }).select('user fullName avatar location');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const usersWithProfiles = users.map((u) => ({
    ...u.toObject(),
    profile: profileMap.get(u._id.toString()) || null,
  }));

  res.status(200).json(
    new ApiResponse(200, { users: usersWithProfiles, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Users fetched successfully')
  );
});

// @desc    Get single user details & activity for admin drawer
// @route   GET /api/v1/admin/users/:id
// @access  Private/Admin
export const getUserDetailsAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  const [profile, postsCount, projectsCount, commentsCount, connectionsCount, reportsAgainstCount, recentPosts, recentProjects] =
    await Promise.all([
      Profile.findOne({ user: user._id }),
      Post.countDocuments({ author: user._id }),
      Project.countDocuments({ $or: [{ owner: user._id }, { members: user._id }] }),
      Comment.countDocuments({ author: user._id }),
      Connection.countDocuments({
        $or: [{ requester: user._id }, { receiver: user._id }],
        status: 'accepted',
      }),
      Report.countDocuments({ reportedUser: user._id }),
      Post.find({ author: user._id }).select('content createdAt isRemoved').sort({ createdAt: -1 }).limit(5),
      Project.find({ owner: user._id }).select('title category status createdAt isRemoved').sort({ createdAt: -1 }).limit(5),
    ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user,
        profile,
        counts: { postsCount, projectsCount, commentsCount, connectionsCount, reportsAgainstCount },
        recentPosts,
        recentProjects,
      },
      'User details fetched successfully'
    )
  );
});

// @desc    Suspend user
// @route   PUT /api/v1/admin/users/:id/suspend
// @access  Private/Admin
export const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+tokenVersion');

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user.role === 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Cannot suspend admin'));
  }

  user.isSuspended = true;
  user.isVerified = false;
  user.suspendedReason = req.body?.reason?.trim() || 'Suspended by administrator';
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'user_suspend',
    targetType: 'user',
    targetId: user._id,
    summary: `Suspended @${user.username}`,
    metadata: { reason: user.suspendedReason },
    req,
  });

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

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'user_activate',
    targetType: 'user',
    targetId: user._id,
    summary: `Activated @${user.username}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, { userId: user._id, isSuspended: false }, 'User activated successfully'));
});

// @desc    Change user role (protecting last active admin)
// @route   PUT /api/v1/admin/users/:id/role
// @access  Private/Admin
export const updateUserRoleAdmin = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  if (user.role === role) {
    return res.status(200).json(new ApiResponse(200, { userId: user._id, role: user.role }, 'Role unchanged'));
  }

  if (user.role === 'admin' && role === 'user') {
    const activeAdminCount = await User.countDocuments({ role: 'admin', isSuspended: { $ne: true } });
    if (activeAdminCount <= 1) {
      return res.status(400).json(new ApiResponse(400, null, 'Cannot demote the last active administrator'));
    }
  }

  const previousRole = user.role;
  user.role = role;
  await user.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'user_role_change',
    targetType: 'user',
    targetId: user._id,
    summary: `Changed role of @${user.username} from ${previousRole} to ${role}`,
    metadata: { previousRole, newRole: role },
    req,
  });

  res.status(200).json(new ApiResponse(200, { userId: user._id, role: user.role }, 'User role updated successfully'));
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

  const username = user.username;
  await Promise.all([
    Profile.findOneAndDelete({ user: user._id }),
    Post.deleteMany({ author: user._id }),
    Comment.deleteMany({ author: user._id }),
    Project.deleteMany({ owner: user._id }),
    CollaborationRequest.deleteMany({ requester: user._id }),
    Report.deleteMany({ reporter: user._id }),
    user.deleteOne(),
  ]);

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'user_delete',
    targetType: 'user',
    targetId: user._id,
    summary: `Permanently deleted user @${username}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, null, 'User deleted successfully'));
});

// @desc    Get all reports (status, category, search)
// @route   GET /api/v1/admin/reports
// @access  Private/Admin
export const getAllReports = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { status, category, search } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ reason: regex }, { description: regex }, { moderationNotes: regex }];
  }

  const [total, reports] = await Promise.all([
    Report.countDocuments(filter),
    Report.find(filter)
      .populate('reporter', 'username email')
      .populate('reportedUser', 'username email isSuspended')
      .populate('reportedPost', 'content isRemoved author')
      .populate('reportedProject', 'title description isRemoved owner')
      .populate('reviewedBy', 'username')
      .populate('history.actor', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.status(200).json(
    new ApiResponse(200, { reports, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Reports fetched successfully')
  );
});

const updateReportState = async ({ req, res, nextStatus, auditAction, successMessage }) => {
  const report = await Report.findById(req.params.id);
  if (!report) {
    return res.status(404).json(new ApiResponse(404, null, 'Report not found'));
  }

  const note = req.body?.moderationNotes?.trim() || '';
  report.status = nextStatus;
  if (note) report.moderationNotes = note;
  report.reviewedBy = req.user._id;
  report.reviewedAt = new Date();
  report.history = report.history || [];
  report.history.push({
    status: nextStatus,
    note: note || `Marked ${nextStatus.replace('_', ' ')}`,
    actor: req.user._id,
    timestamp: new Date(),
  });
  await report.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: auditAction,
    targetType: 'report',
    targetId: report._id,
    summary: `Marked report "${report.reason}" as ${nextStatus}`,
    metadata: { status: nextStatus, note },
    req,
  });

  const populated = await Report.findById(report._id)
    .populate('reporter', 'username email')
    .populate('reportedUser', 'username email isSuspended')
    .populate('reportedPost', 'content isRemoved author')
    .populate('reportedProject', 'title description isRemoved owner')
    .populate('reviewedBy', 'username')
    .populate('history.actor', 'username');

  return res.status(200).json(new ApiResponse(200, populated, successMessage));
};

export const reviewReport = asyncHandler(async (req, res) =>
  updateReportState({
    req,
    res,
    nextStatus: 'under_review',
    auditAction: 'report_review',
    successMessage: 'Report marked under review',
  })
);

export const resolveReport = asyncHandler(async (req, res) =>
  updateReportState({
    req,
    res,
    nextStatus: 'resolved',
    auditAction: 'report_resolve',
    successMessage: 'Report resolved successfully',
  })
);

export const dismissReport = asyncHandler(async (req, res) =>
  updateReportState({
    req,
    res,
    nextStatus: 'dismissed',
    auditAction: 'report_dismiss',
    successMessage: 'Report dismissed successfully',
  })
);

// @desc    Get all posts (admin view with search, author, status, date range)
// @route   GET /api/v1/admin/posts
// @access  Private/Admin
export const getAllPostsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { search, author, status = 'all', dateFrom, dateTo } = req.query;

  const filter = {};
  if (status === 'active') filter.isRemoved = { $ne: true };
  else if (status === 'removed') filter.isRemoved = true;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.content = regex;
  }

  if (author && author.trim()) {
    const authorRegex = new RegExp(escapeRegex(author.trim()), 'i');
    const authorIds = await User.find({ $or: [{ username: authorRegex }, { email: authorRegex }] }).distinct('_id');
    filter.author = { $in: authorIds };
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .populate('author', 'username email')
      .populate('removedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.status(200).json(
    new ApiResponse(200, { posts, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Posts fetched successfully')
  );
});

export const removePostAdmin = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'username');
  if (!post) return res.status(404).json(new ApiResponse(404, null, 'Post not found'));

  post.isRemoved = true;
  post.removedAt = new Date();
  post.removedBy = req.user._id;
  post.removalReason = req.body?.reason?.trim() || 'Removed by moderator';
  await post.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'post_remove',
    targetType: 'post',
    targetId: post._id,
    summary: `Removed post by @${post.author?.username || 'unknown'}`,
    metadata: { reason: post.removalReason },
    req,
  });

  res.status(200).json(new ApiResponse(200, post, 'Post removed from public feed'));
});

export const restorePostAdmin = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'username');
  if (!post) return res.status(404).json(new ApiResponse(404, null, 'Post not found'));

  post.isRemoved = false;
  post.removedAt = null;
  post.removedBy = null;
  post.removalReason = '';
  await post.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'post_restore',
    targetType: 'post',
    targetId: post._id,
    summary: `Restored post by @${post.author?.username || 'unknown'}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, post, 'Post restored successfully'));
});

export const deletePostAdmin = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'username');
  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'post_delete',
    targetType: 'post',
    targetId: post._id,
    summary: `Permanently deleted post by @${post.author?.username || 'unknown'}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, null, 'Post deleted successfully'));
});

// @desc    Get all projects (admin view with search, category, status)
// @route   GET /api/v1/admin/projects
// @access  Private/Admin
export const getAllProjectsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { search, category, status = 'all' } = req.query;

  const filter = {};
  if (status === 'active') filter.isRemoved = { $ne: true };
  else if (status === 'removed') filter.isRemoved = true;
  if (category && category !== 'all') filter.category = category;
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { requiredSkills: regex }];
  }

  const [total, projects] = await Promise.all([
    Project.countDocuments(filter),
    Project.find(filter)
      .populate('owner', 'username email')
      .populate('removedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.status(200).json(
    new ApiResponse(200, { projects, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Projects fetched successfully')
  );
});

export const removeProjectAdmin = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json(new ApiResponse(404, null, 'Project not found'));

  project.isRemoved = true;
  project.removedAt = new Date();
  project.removedBy = req.user._id;
  project.removalReason = req.body?.reason?.trim() || 'Removed by moderator';
  await project.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'project_remove',
    targetType: 'project',
    targetId: project._id,
    summary: `Removed project "${project.title}"`,
    metadata: { reason: project.removalReason },
    req,
  });

  res.status(200).json(new ApiResponse(200, project, 'Project removed from public directory'));
});

export const restoreProjectAdmin = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json(new ApiResponse(404, null, 'Project not found'));

  project.isRemoved = false;
  project.removedAt = null;
  project.removedBy = null;
  project.removalReason = '';
  await project.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'project_restore',
    targetType: 'project',
    targetId: project._id,
    summary: `Restored project "${project.title}"`,
    req,
  });

  res.status(200).json(new ApiResponse(200, project, 'Project restored successfully'));
});

export const deleteProjectAdmin = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return res.status(404).json(new ApiResponse(404, null, 'Project not found'));
  }

  await CollaborationRequest.deleteMany({ project: project._id });
  await project.deleteOne();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'project_delete',
    targetType: 'project',
    targetId: project._id,
    summary: `Permanently deleted project "${project.title}"`,
    req,
  });

  res.status(200).json(new ApiResponse(200, null, 'Project deleted successfully'));
});

// @desc    Get all comments (admin view)
// @route   GET /api/v1/admin/comments
// @access  Private/Admin
export const getAllCommentsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { search, status = 'all' } = req.query;

  const filter = {};
  if (status === 'active') filter.isRemoved = { $ne: true };
  else if (status === 'removed') filter.isRemoved = true;
  if (search && search.trim()) {
    filter.content = new RegExp(escapeRegex(search.trim()), 'i');
  }

  const [total, comments] = await Promise.all([
    Comment.countDocuments(filter),
    Comment.find(filter)
      .populate('author', 'username email')
      .populate('post', 'content')
      .populate('video', 'caption')
      .populate('removedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.status(200).json(
    new ApiResponse(200, { comments, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Comments fetched successfully')
  );
});

export const removeCommentAdmin = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id).populate('author', 'username');
  if (!comment) return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));

  comment.isRemoved = true;
  comment.removedAt = new Date();
  comment.removedBy = req.user._id;
  comment.removalReason = req.body?.reason?.trim() || 'Removed by moderator';
  await comment.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'comment_remove',
    targetType: 'comment',
    targetId: comment._id,
    summary: `Removed comment by @${comment.author?.username || 'unknown'}`,
    metadata: { reason: comment.removalReason },
    req,
  });

  res.status(200).json(new ApiResponse(200, comment, 'Comment removed successfully'));
});

export const restoreCommentAdmin = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id).populate('author', 'username');
  if (!comment) return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));

  comment.isRemoved = false;
  comment.removedAt = null;
  comment.removedBy = null;
  comment.removalReason = '';
  await comment.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'comment_restore',
    targetType: 'comment',
    targetId: comment._id,
    summary: `Restored comment by @${comment.author?.username || 'unknown'}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, comment, 'Comment restored successfully'));
});

export const deleteCommentAdmin = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id).populate('author', 'username');
  if (!comment) return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));

  if (comment.post) {
    await Post.findByIdAndUpdate(comment.post, { $pull: { comments: comment._id } });
  }
  await Comment.deleteMany({ parentComment: comment._id });
  await comment.deleteOne();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'comment_delete',
    targetType: 'comment',
    targetId: comment._id,
    summary: `Deleted comment by @${comment.author?.username || 'unknown'}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, null, 'Comment deleted successfully'));
});

// @desc    Get Roles & Permissions summary
// @route   GET /api/v1/admin/roles
// @access  Private/Admin
export const getRolesOverviewAdmin = asyncHandler(async (req, res) => {
  const [adminUsers, standardUserCount, activeAdminCount] = await Promise.all([
    User.find({ role: 'admin' }).select('username email isSuspended createdAt lastSeen').sort({ createdAt: 1 }),
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'admin', isSuspended: { $ne: true } }),
  ]);

  const permissionMatrix = [
    {
      role: 'user',
      label: 'Developer (Standard)',
      count: standardUserCount,
      permissions: [
        'Create & edit own profile, posts, comments, projects, short videos',
        'Connect with peers, chat in real time, and join collaborative teams',
        'Submit content or user reports for moderation review',
        'Blocked from all /admin routes and role escalation endpoints',
      ],
    },
    {
      role: 'admin',
      label: 'Platform Administrator',
      count: adminUsers.length,
      permissions: [
        'Full access to Admin SaaS Dashboard, Analytics & Audit Logs',
        'Suspend, activate, delete users and manage user roles (last-admin protected)',
        'Review, resolve, dismiss reports and moderate/restore posts, projects, comments',
        'Configure platform-wide moderation & system settings',
      ],
    },
  ];

  res.status(200).json(
    new ApiResponse(
      200,
      {
        admins: adminUsers,
        activeAdminCount,
        standardUserCount,
        lastAdminProtectionEnabled: true,
        permissionMatrix,
      },
      'Roles overview fetched successfully'
    )
  );
});

// @desc    Get paginated, searchable & filterable administrative audit logs
// @route   GET /api/v1/admin/audit-logs
// @access  Private/Admin
export const getAuditLogsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const { search, action, targetType, dateFrom, dateTo } = req.query;

  const filter = {};
  if (action && action !== 'all') filter.action = action;
  if (targetType && targetType !== 'all') filter.targetType = targetType;
  if (search && search.trim()) {
    filter.summary = new RegExp(escapeRegex(search.trim()), 'i');
  }
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .populate('admin', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.status(200).json(
    new ApiResponse(200, { logs, total, page, limit, totalPages: Math.ceil(total / limit) || 1 }, 'Audit logs fetched successfully')
  );
});

// @desc    Get platform settings
// @route   GET /api/v1/admin/settings
// @access  Private/Admin
export const getPlatformSettingsAdmin = asyncHandler(async (req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' }).populate('updatedBy', 'username email');
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  res.status(200).json(new ApiResponse(200, settings, 'Platform settings fetched successfully'));
});

// @desc    Update platform settings
// @route   PUT /api/v1/admin/settings
// @access  Private/Admin
export const updatePlatformSettingsAdmin = asyncHandler(async (req, res) => {
  const { platformName, platformDescription, maintenanceMode, allowNewRegistrations, moderation, notifications } =
    req.body;

  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = new PlatformSetting({ key: 'global' });
  }

  if (platformName !== undefined) settings.platformName = platformName.trim();
  if (platformDescription !== undefined) settings.platformDescription = platformDescription.trim();
  if (typeof maintenanceMode === 'boolean') settings.maintenanceMode = maintenanceMode;
  if (typeof allowNewRegistrations === 'boolean') settings.allowNewRegistrations = allowNewRegistrations;

  if (moderation && typeof moderation === 'object') {
    if (typeof moderation.requireEmailVerification === 'boolean') {
      settings.moderation.requireEmailVerification = moderation.requireEmailVerification;
    }
    if (moderation.autoReviewReportThreshold !== undefined) {
      settings.moderation.autoReviewReportThreshold = Number(moderation.autoReviewReportThreshold);
    }
    if (typeof moderation.enableAutomatedKeywordFilter === 'boolean') {
      settings.moderation.enableAutomatedKeywordFilter = moderation.enableAutomatedKeywordFilter;
    }
  }

  if (notifications && typeof notifications === 'object') {
    if (typeof notifications.emailAlertsOnReport === 'boolean') {
      settings.notifications.emailAlertsOnReport = notifications.emailAlertsOnReport;
    }
    if (typeof notifications.weeklyDigestEnabled === 'boolean') {
      settings.notifications.weeklyDigestEnabled = notifications.weeklyDigestEnabled;
    }
    if (typeof notifications.systemAnnouncementsEnabled === 'boolean') {
      settings.notifications.systemAnnouncementsEnabled = notifications.systemAnnouncementsEnabled;
    }
  }

  settings.updatedBy = req.user._id;
  await settings.save();

  await recordAdminAudit({
    adminId: req.user._id,
    action: 'settings_update',
    targetType: 'settings',
    targetId: settings._id,
    summary: 'Updated platform configuration settings',
    metadata: {
      platformName: settings.platformName,
      maintenanceMode: settings.maintenanceMode,
      allowNewRegistrations: settings.allowNewRegistrations,
    },
    req,
  });

  const populated = await PlatformSetting.findById(settings._id).populate('updatedBy', 'username email');
  res.status(200).json(new ApiResponse(200, populated, 'Platform settings updated successfully'));
});
