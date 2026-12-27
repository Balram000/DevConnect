import Connection from '../models/connection.model.js';
import Post from '../models/post.model.js';
import Project from '../models/project.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import Notification from '../models/notification.model.js';
import Conversation from '../models/conversation.model.js';
import Message from '../models/message.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { computeProfileCompletion } from './profileController.js';

// @desc    Get dashboard statistics for authenticated user
// @route   GET /api/v1/dashboard/stats
// @access  Private
export const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    connectionsCount,
    projectsCount,
    postsCount,
    profile,
    pendingRequestsCount,
    unreadNotificationsCount,
  ] = await Promise.all([
    Connection.countDocuments({
      $or: [
        { requester: userId, status: 'accepted' },
        { receiver: userId, status: 'accepted' },
      ],
    }),
    Project.countDocuments({ $or: [{ owner: userId }, { members: userId }] }),
    Post.countDocuments({ author: userId }),
    Profile.findOne({ user: userId }),
    Connection.countDocuments({ receiver: userId, status: 'pending' }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  const stats = {
    connectionsCount,
    projectsCount,
    postsCount,
    profileViews: profile?.profileViews || 0,
    pendingRequestsCount,
    unreadNotificationsCount,
  };

  res.status(200).json(new ApiResponse(200, stats, 'Dashboard stats fetched successfully'));
});

// @desc    Get recent activity for authenticated user
// @route   GET /api/v1/dashboard/activity
// @access  Private
export const getRecentActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(30, parseInt(req.query.limit, 10) || 10);
  const userId = req.user._id;

  const [recentPosts, recentConnections, recentProjects, recentNotifications] = await Promise.all([
    Post.find({ author: userId })
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .limit(limit),
    Connection.find({
      $or: [
        { requester: userId, status: 'accepted' },
        { receiver: userId, status: 'accepted' },
      ],
    })
      .populate('requester', 'username')
      .populate('receiver', 'username')
      .sort({ updatedAt: -1 })
      .limit(limit),
    Project.find({ $or: [{ owner: userId }, { members: userId }] })
      .populate('owner', 'username')
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.find({ recipient: userId })
      .populate('relatedUser', 'username')
      .sort({ createdAt: -1 })
      .limit(limit),
  ]);

  const activities = [
    ...recentPosts.map((post) => ({
      type: 'post',
      action: 'published a post',
      content: post.content.substring(0, 100),
      date: post.createdAt,
      user: post.author?.username,
    })),
    ...recentConnections.map((conn) => ({
      type: 'connection',
      action: 'connected with',
      content:
        conn.requester?._id.toString() === userId.toString()
          ? conn.receiver?.username
          : conn.requester?.username,
      date: conn.updatedAt,
      user: req.user.username,
    })),
    ...recentProjects.map((project) => ({
      type: 'project',
      action: project.owner?._id.toString() === userId.toString() ? 'created project' : 'joined project',
      content: project.title,
      date: project.createdAt,
      user: project.owner?.username,
    })),
    ...recentNotifications.map((notif) => ({
      type: notif.type || 'notification',
      action: notif.title,
      content: notif.message,
      date: notif.createdAt,
      user: notif.relatedUser?.username || 'System',
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);

  res.status(200).json(new ApiResponse(200, activities, 'Recent activity fetched successfully'));
});

// @desc    Get pending connection requests for dashboard
// @route   GET /api/v1/dashboard/pending-requests
// @access  Private
export const getPendingRequests = asyncHandler(async (req, res) => {
  const requests = await Connection.find({
    receiver: req.user._id,
    status: 'pending',
  })
    .populate('requester', 'username email')
    .sort({ createdAt: -1 });

  const requesterIds = requests.map((r) => r.requester?._id).filter(Boolean);
  const profiles = await Profile.find({ user: { $in: requesterIds } }).select('user fullName avatar skills');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const enriched = requests.map((r) => {
    const obj = r.toObject();
    if (obj.requester) {
      obj.requester.profile = profileMap.get(obj.requester._id.toString()) || null;
    }
    return obj;
  });

  res.status(200).json(new ApiResponse(200, enriched, 'Pending requests fetched successfully'));
});

// @desc    Get recent messages, notifications, completion, suggested devs & trending projects
// @route   GET /api/v1/dashboard/overview
// @access  Private
export const getDashboardOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [allConversationIds, conversations, notifications, myProfile, existingConns, suspendedUserIds] =
    await Promise.all([
      Conversation.find({ participants: userId }).distinct('_id'),
      Conversation.find({ participants: userId })
        .populate('participants', 'username email')
        .populate({
          path: 'lastMessage',
          populate: { path: 'sender', select: 'username' },
        })
        .sort({ updatedAt: -1 })
        .limit(5),
      Notification.find({ recipient: userId })
        .populate('relatedUser', 'username')
        .sort({ createdAt: -1 })
        .limit(5),
      Profile.findOne({ user: userId }),
      Connection.find({
        $or: [{ requester: userId }, { receiver: userId }],
        status: { $in: ['pending', 'accepted'] },
      }).select('requester receiver'),
      User.find({ $or: [{ isSuspended: true }, { role: 'admin' }] }).distinct('_id'),
    ]);

  const unreadMessagesCount =
    allConversationIds.length > 0
      ? await Message.countDocuments({
          conversation: { $in: allConversationIds },
          sender: { $ne: userId },
          readBy: { $ne: userId },
        })
      : 0;

  const excludedUserIds = new Set([
    userId.toString(),
    ...suspendedUserIds.map((id) => id.toString()),
    ...(req.user.blockedUsers || []).map((id) => id.toString()),
    ...existingConns.flatMap((c) => [c.requester.toString(), c.receiver.toString()]),
  ]);

  const mySkillsLower = new Set((myProfile?.skills || []).map((s) => s.toLowerCase()));

  const candidateProfiles = await Profile.find({
    user: { $nin: Array.from(excludedUserIds) },
  })
    .populate('user', 'username isOnline')
    .sort({ updatedAt: -1 })
    .limit(20);

  const suggestedDevelopers = candidateProfiles
    .filter((p) => p.user)
    .map((p) => {
      const overlap = (p.skills || []).filter((s) => mySkillsLower.has(s.toLowerCase())).length;
      const matchPercent =
        mySkillsLower.size > 0
          ? Math.min(100, Math.round((overlap / Math.max(mySkillsLower.size, 1)) * 100))
          : 0;
      return {
        ...p.toObject(),
        sharedSkillsCount: overlap,
        matchPercent,
      };
    })
    .sort((a, b) => b.sharedSkillsCount - a.sharedSkillsCount)
    .slice(0, 4);

  const trendingProjects = await Project.find({ status: { $in: ['open', 'in-progress'] } })
    .populate('owner', 'username')
    .select('title description category status requiredSkills members owner createdAt updatedAt')
    .sort({ updatedAt: -1 })
    .limit(12)
    .then((list) =>
      list
        .sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0))
        .slice(0, 4)
    );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        recentConversations: conversations,
        recentNotifications: notifications,
        unreadMessagesCount,
        profileCompletion: computeProfileCompletion(myProfile),
        suggestedDevelopers,
        trendingProjects,
      },
      'Dashboard overview fetched successfully'
    )
  );
});
