import Profile from '../models/profile.model.js';
import Project from '../models/project.model.js';
import Connection from '../models/connection.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const enrichProfile = async (profileDoc, viewerId) => {
  const userId = profileDoc.user?._id || profileDoc.user;

  const [projects, connectionsCount, connectionDoc] = await Promise.all([
    Project.find({ $or: [{ owner: userId }, { members: userId }] })
      .select('title description category status githubUrl liveDemoUrl requiredSkills createdAt')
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

  return {
    ...profileDoc.toObject(),
    projects,
    connectionsCount,
    connectionStatus,
    connectionId,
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

  const enriched = await enrichProfile(profile, req.user._id);
  res.status(200).json(new ApiResponse(200, enriched, 'Profile fetched successfully'));
});
