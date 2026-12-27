import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import Project from '../models/project.model.js';
import Post from '../models/post.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';

// @desc    Global search across developers, projects, and posts
// @route   GET /api/v1/search?q=...
// @access  Private
export const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(200).json(
      new ApiResponse(200, { developers: [], projects: [], posts: [] }, 'Empty search query')
    );
  }

  const regex = new RegExp(escapeRegex(q), 'i');
  const blockedByUsers = await User.find({ blockedUsers: req.user._id }).distinct('_id');
  const excludedIds = [req.user._id, ...(req.user.blockedUsers || []), ...blockedByUsers];

  const [matchingProfiles, projects, posts] = await Promise.all([
    Profile.aggregate([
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
          'user._id': { $nin: excludedIds },
          'user.isSuspended': { $ne: true },
          $or: [
            { fullName: regex },
            { bio: regex },
            { skills: regex },
            { 'user.username': regex },
          ],
        },
      },
      { $limit: 5 },
      {
        $project: {
          _id: 1,
          fullName: 1,
          avatar: 1,
          skills: 1,
          location: 1,
          'user._id': 1,
          'user.username': 1,
        },
      },
    ]),
    Project.find({
      $or: [{ title: regex }, { description: regex }, { requiredSkills: regex }],
    })
      .select('title category status owner requiredSkills')
      .populate('owner', 'username')
      .sort({ createdAt: -1 })
      .limit(5),
    Post.find({
      author: { $nin: [...(req.user.blockedUsers || []), ...blockedByUsers] },
      $or: [{ content: regex }, { hashtags: regex }],
    })
      .select('content hashtags author createdAt')
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        developers: matchingProfiles,
        projects,
        posts,
      },
      'Search results fetched'
    )
  );
});
