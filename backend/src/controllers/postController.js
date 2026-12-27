import Post from '../models/post.model.js';
import Comment from '../models/comment.model.js';
import Profile from '../models/profile.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginateResults } from '../utils/pagination.js';
import { createNotification } from '../utils/notify.js';
import { escapeRegex } from '../utils/sanitize.js';

const enrichPostsWithProfiles = async (posts) => {
  const authorIds = posts.map((p) => p.author?._id || p.author).filter(Boolean);
  const profiles = await Profile.find({ user: { $in: authorIds } }).select('user fullName avatar');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  return posts.map((post) => {
    const obj = post.toObject ? post.toObject() : post;
    if (obj.author?._id) {
      obj.author.profile = profileMap.get(obj.author._id.toString()) || null;
    }
    return obj;
  });
};

// @desc    Get all posts (feed)
// @route   GET /api/v1/posts
// @access  Private
export const getAllPosts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, author } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const filter = {};
  if (search && search.trim()) {
    filter.content = new RegExp(escapeRegex(search.trim()), 'i');
  }
  if (author) {
    filter.author = author;
  }

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .populate('author', 'username email')
    .populate('likes', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const enriched = await enrichPostsWithProfiles(posts);
  const result = paginateResults(enriched, parseInt(page, 10) || 1, limitNum, total);

  res.status(200).json(new ApiResponse(200, result, 'Posts fetched successfully'));
});

// @desc    Get post by ID
// @route   GET /api/v1/posts/:id
// @access  Private
export const getPostById = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate('author', 'username email')
    .populate('likes', 'username email')
    .populate({
      path: 'comments',
      populate: { path: 'author', select: 'username email' },
    });

  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  const [enriched] = await enrichPostsWithProfiles([post]);
  res.status(200).json(new ApiResponse(200, enriched, 'Post fetched successfully'));
});

// @desc    Create post
// @route   POST /api/v1/posts
// @access  Private
export const createPost = asyncHandler(async (req, res) => {
  const { content, images } = req.body;

  const post = await Post.create({
    author: req.user._id,
    content,
    images: Array.isArray(images) ? images : [],
  });

  const populatedPost = await Post.findById(post._id)
    .populate('author', 'username email')
    .populate('likes', 'username email');

  const [enriched] = await enrichPostsWithProfiles([populatedPost]);
  res.status(201).json(new ApiResponse(201, enriched, 'Post created successfully'));
});

// @desc    Update post
// @route   PUT /api/v1/posts/:id
// @access  Private
export const updatePost = asyncHandler(async (req, res) => {
  const { content, images } = req.body;

  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  if (post.author.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (content !== undefined) post.content = content;
  if (images !== undefined) post.images = images;
  await post.save();

  const updatedPost = await Post.findById(post._id)
    .populate('author', 'username email')
    .populate('likes', 'username email');

  const [enriched] = await enrichPostsWithProfiles([updatedPost]);
  res.status(200).json(new ApiResponse(200, enriched, 'Post updated successfully'));
});

// @desc    Delete post
// @route   DELETE /api/v1/posts/:id
// @access  Private
export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Post deleted successfully'));
});

// @desc    Like/unlike post
// @route   POST /api/v1/posts/:id/like
// @access  Private
export const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  const userIdStr = req.user._id.toString();
  const alreadyLiked = post.likes.some((id) => id.toString() === userIdStr);

  if (alreadyLiked) {
    post.likes = post.likes.filter((id) => id.toString() !== userIdStr);
  } else {
    post.likes.push(req.user._id);

    await createNotification({
      recipient: post.author,
      type: 'like',
      title: 'New Like',
      message: `${req.user.username} liked your post`,
      relatedUser: req.user._id,
      relatedPost: post._id,
    });
  }

  await post.save();

  const updatedPost = await Post.findById(post._id)
    .populate('author', 'username email')
    .populate('likes', 'username email');

  const [enriched] = await enrichPostsWithProfiles([updatedPost]);
  res.status(200).json(new ApiResponse(200, enriched, alreadyLiked ? 'Post unliked' : 'Post liked'));
});

// @desc    Get post comments
// @route   GET /api/v1/posts/:id/comments
// @access  Private
export const getPostComments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const total = await Comment.countDocuments({ post: req.params.id, parentComment: null });
  const comments = await Comment.find({ post: req.params.id, parentComment: null })
    .populate('author', 'username email')
    .populate({
      path: 'replies',
      populate: { path: 'author', select: 'username email' },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const result = paginateResults(comments, parseInt(page, 10) || 1, limitNum, total);
  res.status(200).json(new ApiResponse(200, result, 'Comments fetched successfully'));
});
