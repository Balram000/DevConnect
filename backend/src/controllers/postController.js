import Post from '../models/post.model.js';
import Comment from '../models/comment.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginateResults } from '../utils/pagination.js';
import { createNotification } from '../utils/notify.js';
import { escapeRegex } from '../utils/sanitize.js';

const extractHashtags = (content = '') => {
  const matches = String(content).match(/#([a-zA-Z0-9_-]{2,32})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
};

const extractMentions = async (content = '', excludeUserId = null) => {
  const matches = String(content).match(/@([a-zA-Z0-9_]{3,20})/g) || [];
  const usernames = Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
  if (usernames.length === 0) return [];
  const regexes = usernames.map((u) => new RegExp(`^${escapeRegex(u)}$`, 'i'));
  const users = await User.find({ username: { $in: regexes } }).select('_id username');
  return users.filter((u) => !excludeUserId || u._id.toString() !== excludeUserId.toString());
};

const sanitizeVideo = (video) => {
  if (!video || typeof video !== 'object' || !video.url?.trim()) {
    return undefined;
  }
  return {
    url: String(video.url).trim(),
    publicId: String(video.publicId || '').trim(),
    thumbnailUrl: String(video.thumbnailUrl || '').trim(),
    duration: Number(video.duration || 0),
  };
};

const sanitizeCodeSnippet = (snippet) => {
  if (!snippet || typeof snippet !== 'object' || !snippet.code?.trim()) {
    return undefined;
  }
  return {
    language: String(snippet.language || 'javascript').trim().slice(0, 40),
    filename: String(snippet.filename || '').trim().slice(0, 100),
    code: String(snippet.code).slice(0, 10000),
  };
};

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
  const { page = 1, limit = 10, search, author, hashtag, bookmarked, sort = 'latest' } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const blockedByUsers = await User.find({ blockedUsers: req.user._id }).distinct('_id');
  const excludedAuthors = [
    ...(req.user.blockedUsers || []),
    ...blockedByUsers,
  ];

  const filter = { isRemoved: { $ne: true } };
  if (search && search.trim()) {
    filter.content = new RegExp(escapeRegex(search.trim()), 'i');
  }
  if (author) {
    filter.author = author;
  } else if (excludedAuthors.length > 0) {
    filter.author = { $nin: excludedAuthors };
  }
  if (hashtag && hashtag.trim()) {
    filter.hashtags = hashtag.trim().replace(/^#/, '').toLowerCase();
  }
  if (bookmarked === 'true') {
    filter.bookmarks = req.user._id;
  }

  const total = await Post.countDocuments(filter);

  let posts;
  if (sort === 'popular' || sort === 'recommended') {
    const agg = await Post.aggregate([
      { $match: filter },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ['$likes', []] } },
          commentsCount: { $size: { $ifNull: ['$comments', []] } },
          sharesVal: { $ifNull: ['$sharesCount', 0] },
        },
      },
      ...(sort === 'recommended'
        ? [
            {
              $addFields: {
                score: {
                  $add: [
                    { $multiply: ['$likesCount', 3] },
                    { $multiply: ['$commentsCount', 4] },
                    { $multiply: ['$sharesVal', 5] },
                  ],
                },
              },
            },
            { $sort: { score: -1, createdAt: -1 } },
          ]
        : [{ $sort: { likesCount: -1, createdAt: -1 } }]),
      { $skip: skip },
      { $limit: limitNum },
      { $project: { _id: 1 } },
    ]);
    const ids = agg.map((a) => a._id);
    const docs = await Post.find({ _id: { $in: ids } })
      .populate('author', 'username email')
      .populate('likes', 'username email');
    const docMap = new Map(docs.map((d) => [d._id.toString(), d]));
    posts = ids.map((id) => docMap.get(id.toString())).filter(Boolean);
  } else {
    posts = await Post.find(filter)
      .populate('author', 'username email')
      .populate('likes', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
  }

  const enriched = await enrichPostsWithProfiles(posts);
  const result = paginateResults(enriched, parseInt(page, 10) || 1, limitNum, total);

  res.status(200).json(new ApiResponse(200, result, 'Posts fetched successfully'));
});

// @desc    Get trending hashtags
// @route   GET /api/v1/posts/trending-hashtags
// @access  Private
export const getTrendingHashtags = asyncHandler(async (req, res) => {
  const tags = await Post.aggregate([
    { $unwind: '$hashtags' },
    { $group: { _id: '$hashtags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
    { $project: { _id: 0, tag: '$_id', count: 1 } },
  ]);

  res.status(200).json(new ApiResponse(200, tags, 'Trending hashtags fetched'));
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

  if (!post || post.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  const [enriched] = await enrichPostsWithProfiles([post]);
  res.status(200).json(new ApiResponse(200, enriched, 'Post fetched successfully'));
});

// @desc    Create post
// @route   POST /api/v1/posts
// @access  Private
export const createPost = asyncHandler(async (req, res) => {
  const { content, images, codeSnippet, video } = req.body;
  const mentionedUsers = await extractMentions(content, req.user._id);

  const post = await Post.create({
    author: req.user._id,
    content,
    images: Array.isArray(images) ? images : [],
    video: sanitizeVideo(video),
    hashtags: extractHashtags(content),
    mentions: mentionedUsers.map((u) => u._id),
    codeSnippet: sanitizeCodeSnippet(codeSnippet),
  });

  for (const mentioned of mentionedUsers) {
    await createNotification({
      recipient: mentioned._id,
      type: 'mention',
      title: 'You were mentioned',
      message: `${req.user.username} mentioned you in a post`,
      relatedUser: req.user._id,
      relatedPost: post._id,
    });
  }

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
  const { content, images, codeSnippet } = req.body;

  const post = await Post.findById(req.params.id);

  if (!post || post.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  if (post.author.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  if (content !== undefined) {
    post.content = content;
    post.hashtags = extractHashtags(content);
  }
  if (images !== undefined) post.images = images;
  if (codeSnippet !== undefined) {
    post.codeSnippet = sanitizeCodeSnippet(codeSnippet) || { language: '', filename: '', code: '' };
  }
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

  if (!post || post.isRemoved) {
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

  if (!post || post.isRemoved) {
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

// @desc    Bookmark / unbookmark post
// @route   POST /api/v1/posts/:id/bookmark
// @access  Private
export const toggleBookmark = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  const userIdStr = req.user._id.toString();
  const alreadyBookmarked = (post.bookmarks || []).some((id) => id.toString() === userIdStr);

  if (alreadyBookmarked) {
    post.bookmarks = post.bookmarks.filter((id) => id.toString() !== userIdStr);
  } else {
    post.bookmarks.push(req.user._id);
  }

  await post.save();

  const updatedPost = await Post.findById(post._id)
    .populate('author', 'username email')
    .populate('likes', 'username email');

  const [enriched] = await enrichPostsWithProfiles([updatedPost]);
  res.status(200).json(
    new ApiResponse(200, enriched, alreadyBookmarked ? 'Bookmark removed' : 'Post saved to bookmarks')
  );
});

// @desc    Increment post share count
// @route   POST /api/v1/posts/:id/share
// @access  Private
export const sharePost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $inc: { sharesCount: 1 } },
    { returnDocument: 'after' }
  ).select('sharesCount');
  if (!post || post.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }
  res.status(200).json(new ApiResponse(200, post, 'Post share recorded'));
});

// @desc    Get post comments
// @route   GET /api/v1/posts/:id/comments
// @access  Private
export const getPostComments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { skip, limit: limitNum } = getPagination(page, limit);

  const total = await Comment.countDocuments({
    post: req.params.id,
    parentComment: null,
    isRemoved: { $ne: true },
  });
  const comments = await Comment.find({
    post: req.params.id,
    parentComment: null,
    isRemoved: { $ne: true },
  })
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
