import Video from '../models/video.model.js';
import Comment from '../models/comment.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginateResults } from '../utils/pagination.js';
import { createNotification } from '../utils/notify.js';

const extractHashtags = (text = '') => {
  const matches = String(text).match(/#([a-zA-Z0-9_-]{2,32})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
};

const enrichVideos = async (videos) => {
  const authorIds = videos.map((v) => v.author?._id || v.author).filter(Boolean);
  const profiles = await Profile.find({ user: { $in: authorIds } }).select('user fullName avatar headline');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));
  return videos.map((v) => {
    const obj = v.toObject ? v.toObject() : v;
    if (obj.author?._id) {
      obj.author.profile = profileMap.get(obj.author._id.toString()) || null;
    }
    return obj;
  });
};

// @desc    Create a short developer video
// @route   POST /api/v1/videos
// @access  Private
export const createVideo = asyncHandler(async (req, res) => {
  const {
    videoUrl,
    videoPublicId = '',
    thumbnailUrl = '',
    caption = '',
    duration = 0,
    section = 'general',
  } = req.body;

  const video = await Video.create({
    author: req.user._id,
    videoUrl,
    videoPublicId,
    thumbnailUrl,
    caption,
    hashtags: extractHashtags(caption),
    duration: Number(duration || 0),
    section,
  });

  const populated = await Video.findById(video._id).populate('author', 'username email');
  const [enriched] = await enrichVideos([populated]);
  res.status(201).json(new ApiResponse(201, enriched, 'Video published successfully'));
});

// @desc    List short videos (paginated, filter by hashtag/author/bookmarked)
// @route   GET /api/v1/videos
// @access  Private
export const getVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, hashtag, author, bookmarked, section, sort = 'latest' } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const blockedByUsers = await User.find({ blockedUsers: req.user._id }).distinct('_id');
  const excludedAuthors = [...(req.user.blockedUsers || []), ...blockedByUsers];

  const filter = {};
  if (author) filter.author = author;
  else if (excludedAuthors.length > 0) filter.author = { $nin: excludedAuthors };
  if (hashtag) filter.hashtags = String(hashtag).replace(/^#/, '').trim().toLowerCase();
  if (section && section !== 'all') filter.section = String(section).trim().toLowerCase();
  if (bookmarked === 'true') filter.bookmarks = req.user._id;

  const total = await Video.countDocuments(filter);
  const sortOrder = sort === 'popular' ? { viewsCount: -1, createdAt: -1 } : { createdAt: -1 };

  const videos = await Video.find(filter)
    .populate('author', 'username email')
    .sort(sortOrder)
    .skip(skip)
    .limit(limitNum);

  const enriched = await enrichVideos(videos);
  const result = paginateResults(enriched, parseInt(page, 10) || 1, limitNum, total);
  res.status(200).json(new ApiResponse(200, result, 'Videos fetched successfully'));
});

// @desc    Increment video view count
// @route   POST /api/v1/videos/:id/view
// @access  Private
export const viewVideo = asyncHandler(async (req, res) => {
  const video = await Video.findByIdAndUpdate(
    req.params.id,
    { $inc: { viewsCount: 1 } },
    { returnDocument: 'after' }
  ).select('viewsCount');
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));
  res.status(200).json(new ApiResponse(200, video, 'View recorded'));
});

// @desc    Toggle like on video
// @route   POST /api/v1/videos/:id/like
// @access  Private
export const likeVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));

  const userIdStr = req.user._id.toString();
  const alreadyLiked = video.likes.some((id) => id.toString() === userIdStr);

  if (alreadyLiked) {
    video.likes = video.likes.filter((id) => id.toString() !== userIdStr);
  } else {
    video.likes.push(req.user._id);
    if (video.author.toString() !== userIdStr) {
      await createNotification({
        recipient: video.author,
        type: 'video_like',
        title: 'New Video Like',
        message: `${req.user.username} liked your short video`,
        relatedUser: req.user._id,
        relatedVideo: video._id,
      });
    }
  }
  await video.save();

  const populated = await Video.findById(video._id).populate('author', 'username email');
  const [enriched] = await enrichVideos([populated]);
  res.status(200).json(new ApiResponse(200, enriched, alreadyLiked ? 'Video unliked' : 'Video liked'));
});

// @desc    Toggle bookmark/save on video
// @route   POST /api/v1/videos/:id/bookmark
// @access  Private
export const toggleVideoBookmark = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));

  const userIdStr = req.user._id.toString();
  const alreadySaved = video.bookmarks.some((id) => id.toString() === userIdStr);

  if (alreadySaved) {
    video.bookmarks = video.bookmarks.filter((id) => id.toString() !== userIdStr);
  } else {
    video.bookmarks.push(req.user._id);
  }
  await video.save();

  res.status(200).json(
    new ApiResponse(200, { bookmarks: video.bookmarks, saved: !alreadySaved }, alreadySaved ? 'Removed from saved' : 'Video saved')
  );
});

// @desc    Increment share count on video
// @route   POST /api/v1/videos/:id/share
// @access  Private
export const shareVideo = asyncHandler(async (req, res) => {
  const video = await Video.findByIdAndUpdate(
    req.params.id,
    { $inc: { sharesCount: 1 } },
    { returnDocument: 'after' }
  ).select('sharesCount');
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));
  res.status(200).json(new ApiResponse(200, video, 'Share count updated'));
});

// @desc    Get comments on a video
// @route   GET /api/v1/videos/:id/comments
// @access  Private
export const getVideoComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ video: req.params.id, parentComment: null })
    .populate('author', 'username email')
    .sort({ createdAt: -1 })
    .limit(100);
  res.status(200).json(new ApiResponse(200, comments, 'Video comments fetched'));
});

// @desc    Add comment to a video (reuses existing Comment model)
// @route   POST /api/v1/videos/:id/comments
// @access  Private
export const addVideoComment = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));

  const comment = await Comment.create({
    video: video._id,
    author: req.user._id,
    content: req.body.content,
  });

  video.comments.push(comment._id);
  await video.save();

  if (video.author.toString() !== req.user._id.toString()) {
    await createNotification({
      recipient: video.author,
      type: 'video_comment',
      title: 'New Video Comment',
      message: `${req.user.username} commented on your short video`,
      relatedUser: req.user._id,
      relatedVideo: video._id,
    });
  }

  const populated = await Comment.findById(comment._id).populate('author', 'username email');
  res.status(201).json(new ApiResponse(201, populated, 'Comment added'));
});

// @desc    Delete own video
// @route   DELETE /api/v1/videos/:id
// @access  Private (Owner or Admin)
export const deleteVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json(new ApiResponse(404, null, 'Video not found'));

  if (video.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to delete this video'));
  }

  await Comment.deleteMany({ video: video._id });
  await video.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Video deleted successfully'));
});
