import Profile from '../models/profile.model.js';
import Project from '../models/project.model.js';
import Post from '../models/post.model.js';
import Connection from '../models/connection.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const computeProfileCompletion = (profile) => {
  const checks = [
    { key: 'fullName', label: 'Full Name', done: Boolean(profile?.fullName?.trim()) },
    { key: 'bio', label: 'Bio', done: Boolean(profile?.bio?.trim()) },
    { key: 'location', label: 'Location', done: Boolean(profile?.location?.trim()) },
    { key: 'avatar', label: 'Profile Photo', done: Boolean(profile?.avatar) },
    { key: 'coverImage', label: 'Cover Image', done: Boolean(profile?.coverImage) },
    { key: 'skills', label: 'Technical Skills', done: (profile?.skills?.length || 0) > 0 },
    { key: 'experience', label: 'Work Experience', done: (profile?.experience?.length || 0) > 0 },
    {
      key: 'links',
      label: 'Social / Portfolio Link',
      done: Boolean(profile?.githubUrl || profile?.linkedinUrl || profile?.portfolioUrl),
    },
  ];
  const completedCount = checks.filter((c) => c.done).length;
  return {
    percentage: Math.round((completedCount / checks.length) * 100),
    completedCount,
    totalCount: checks.length,
    missingFields: checks.filter((c) => !c.done).map(({ key, label }) => ({ key, label })),
  };
};

const getUserActivityFeed = async (userId, limit = 10) => {
  const [recentPosts, recentProjects, recentConnections] = await Promise.all([
    Post.find({ author: userId })
      .select('content createdAt likes comments')
      .sort({ createdAt: -1 })
      .limit(limit),
    Project.find({ $or: [{ owner: userId }, { members: userId }] })
      .select('title category status owner createdAt')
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
  ]);

  return [
    ...recentPosts.map((p) => ({
      type: 'post',
      title: 'Published a post',
      description: p.content.slice(0, 120),
      date: p.createdAt,
      meta: `${p.likes?.length || 0} likes`,
      targetPath: '/feed',
    })),
    ...recentProjects.map((pr) => ({
      type: 'project',
      title: pr.owner?.toString() === userId.toString() ? 'Created project' : 'Joined project',
      description: pr.title,
      date: pr.createdAt,
      meta: pr.category,
      targetPath: `/projects/${pr._id}`,
    })),
    ...recentConnections.map((c) => {
      const peer =
        c.requester?._id?.toString() === userId.toString() ? c.receiver : c.requester;
      return {
        type: 'connection',
        title: 'Connected with developer',
        description: peer?.username ? `@${peer.username}` : 'Developer',
        date: c.updatedAt,
        targetPath: peer?._id ? `/profile/${peer._id}` : '/discover',
      };
    }),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);
};

const enrichProfile = async (profileDoc, viewerId) => {
  const userId = profileDoc.user?._id || profileDoc.user;

  const [projects, connectionsCount, connectionDoc, recentActivity] = await Promise.all([
    Project.find({ $or: [{ owner: userId }, { members: userId }] })
      .select('title description category status githubUrl liveDemoUrl requiredSkills members createdAt')
      .sort({ createdAt: -1 }),
    Connection.countDocuments({
      $or: [
        { requester: userId, status: 'accepted' },
        { receiver: userId, status: 'accepted' },
      ],
    }),
    viewerId && viewerId.toString() !== userId.toString()
      ? Connection.findOne({
          $or: [
            { requester: viewerId, receiver: userId },
            { requester: userId, receiver: viewerId },
          ],
        })
      : Promise.resolve(null),
    getUserActivityFeed(userId, 10),
  ]);

  let connectionStatus = 'none';
  let connectionId = null;
  if (connectionDoc) {
    connectionId = connectionDoc._id;
    if (connectionDoc.status === 'accepted') {
      connectionStatus = 'connected';
    } else if (connectionDoc.status === 'pending') {
      connectionStatus =
        connectionDoc.requester.toString() === viewerId.toString()
          ? 'pending_sent'
          : 'pending_received';
    }
  }

  const isBlocked = Boolean(
    viewerId &&
      Array.isArray(profileDoc._viewerBlockedUsers) &&
      profileDoc._viewerBlockedUsers.some((id) => id.toString() === userId.toString())
  );

  return {
    ...profileDoc.toObject(),
    projects,
    connectionsCount,
    connectionStatus,
    connectionId,
    isBlocked,
    profileCompletion: computeProfileCompletion(profileDoc),
    recentActivity,
  };
};

// @desc    Get my profile
// @route   GET /api/v1/profiles/me
// @access  Private
export const getMyProfile = asyncHandler(async (req, res) => {
  let profile = await Profile.findOne({ user: req.user._id }).populate('user', '-password');

  if (!profile) {
    profile = await Profile.create({ user: req.user._id, fullName: req.user.username });
    profile = await Profile.findById(profile._id).populate('user', '-password');
  }

  profile._viewerBlockedUsers = req.user.blockedUsers || [];
  const enriched = await enrichProfile(profile, req.user._id);
  res.status(200).json(new ApiResponse(200, enriched, 'Profile fetched successfully'));
});

// @desc    Update my profile
// @route   PUT /api/v1/profiles/me
// @access  Private
export const updateMyProfile = asyncHandler(async (req, res) => {
  const {
    fullName,
    bio,
    location,
    avatar,
    coverImage,
    skills,
    experience,
    education,
    githubUrl,
    linkedinUrl,
    portfolioUrl,
    socialLinks,
  } = req.body;

  let profile = await Profile.findOne({ user: req.user._id });

  if (!profile) {
    profile = await Profile.create({
      user: req.user._id,
      fullName: fullName ?? req.user.username,
      bio: bio ?? '',
      location: location ?? '',
      avatar: avatar ?? '',
      coverImage: coverImage ?? '',
      skills: skills ?? [],
      experience: experience ?? [],
      education: education ?? [],
      githubUrl: githubUrl ?? '',
      linkedinUrl: linkedinUrl ?? '',
      portfolioUrl: portfolioUrl ?? '',
      socialLinks: socialLinks ?? {},
    });
  } else {
    if (fullName !== undefined) profile.fullName = fullName;
    if (bio !== undefined) profile.bio = bio;
    if (location !== undefined) profile.location = location;
    if (avatar !== undefined) profile.avatar = avatar;
    if (coverImage !== undefined) profile.coverImage = coverImage;
    if (skills !== undefined) profile.skills = skills;
    if (experience !== undefined) profile.experience = experience;
    if (education !== undefined) profile.education = education;
    if (githubUrl !== undefined) profile.githubUrl = githubUrl;
    if (linkedinUrl !== undefined) profile.linkedinUrl = linkedinUrl;
    if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
    if (socialLinks !== undefined) profile.socialLinks = socialLinks;

    await profile.save();
  }

  const populated = await Profile.findById(profile._id).populate('user', '-password');
  const enriched = await enrichProfile(populated, req.user._id);

  res.status(200).json(new ApiResponse(200, enriched, 'Profile updated successfully'));
});

// @desc    Get profile by user ID
// @route   GET /api/v1/profiles/:userId
// @access  Private
export const getProfileByUserId = asyncHandler(async (req, res) => {
  const profile = await Profile.findOne({ user: req.params.userId }).populate('user', '-password');

  if (!profile) {
    return res.status(404).json(new ApiResponse(404, null, 'Profile not found'));
  }

  if (req.user._id.toString() !== req.params.userId) {
    profile.profileViews = (profile.profileViews || 0) + 1;
    await profile.save();
  }

  profile._viewerBlockedUsers = req.user.blockedUsers || [];
  const enriched = await enrichProfile(profile, req.user._id);
  res.status(200).json(new ApiResponse(200, enriched, 'Profile fetched successfully'));
});

// @desc    Get developer activity timeline
// @route   GET /api/v1/profiles/:userId/activity
// @access  Private
export const getProfileActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const activity = await getUserActivityFeed(req.params.userId, limit);
  res.status(200).json(new ApiResponse(200, activity, 'Developer activity fetched'));
});
