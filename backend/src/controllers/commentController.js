import Comment from '../models/comment.model.js';
import Post from '../models/post.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

// @desc    Get comment by ID
// @route   GET /api/v1/comments/:id
// @access  Private
export const getCommentById = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id)
    .populate('author', 'username email')
    .populate({
      path: 'replies',
      populate: { path: 'author', select: 'username email' },
    });

  if (!comment || comment.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));
  }

  res.status(200).json(new ApiResponse(200, comment, 'Comment fetched successfully'));
});

// @desc    Create comment
// @route   POST /api/v1/comments/posts/:postId/comments
// @access  Private
export const createComment = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { content, parentCommentId } = req.body;

  const post = await Post.findById(postId);
  if (!post) {
    return res.status(404).json(new ApiResponse(404, null, 'Post not found'));
  }

  const comment = await Comment.create({
    post: postId,
    author: req.user._id,
    content,
    parentComment: parentCommentId || null,
  });

  if (parentCommentId) {
    const parentComment = await Comment.findById(parentCommentId);
    if (parentComment) {
      parentComment.replies.push(comment._id);
      await parentComment.save();
    }
  } else {
    post.comments.push(comment._id);
    await post.save();
  }

  await createNotification({
    recipient: post.author,
    type: 'comment',
    title: 'New Comment',
    message: `${req.user.username} commented on your post`,
    relatedUser: req.user._id,
    relatedPost: post._id,
  });

  const populatedComment = await Comment.findById(comment._id).populate('author', 'username email');
  res.status(201).json(new ApiResponse(201, populatedComment, 'Comment created successfully'));
});

// @desc    Update comment
// @route   PUT /api/v1/comments/:id
// @access  Private
export const updateComment = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const comment = await Comment.findById(req.params.id);

  if (!comment || comment.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));
  }

  if (comment.author.toString() !== req.user._id.toString()) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  comment.content = content || comment.content;
  await comment.save();

  const updatedComment = await Comment.findById(comment._id)
    .populate('author', 'username email')
    .populate('replies');

  res.status(200).json(new ApiResponse(200, updatedComment, 'Comment updated successfully'));
});

// @desc    Delete comment
// @route   DELETE /api/v1/comments/:id
// @access  Private
export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment || comment.isRemoved) {
    return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));
  }

  if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const post = await Post.findById(comment.post);
  if (post) {
    post.comments = post.comments.filter((id) => id.toString() !== comment._id.toString());
    await post.save();
  }

  if (comment.parentComment) {
    const parentComment = await Comment.findById(comment.parentComment);
    if (parentComment) {
      parentComment.replies = parentComment.replies.filter(
        (id) => id.toString() !== comment._id.toString()
      );
      await parentComment.save();
    }
  }

  await Comment.deleteMany({ parentComment: comment._id });
  await comment.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Comment deleted successfully'));
});

// @desc    Reply to comment
// @route   POST /api/v1/comments/:id/reply
// @access  Private
export const replyToComment = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const parentComment = await Comment.findById(req.params.id);
  if (!parentComment) {
    return res.status(404).json(new ApiResponse(404, null, 'Comment not found'));
  }

  const reply = await Comment.create({
    post: parentComment.post,
    author: req.user._id,
    content,
    parentComment: parentComment._id,
  });

  parentComment.replies.push(reply._id);
  await parentComment.save();

  await createNotification({
    recipient: parentComment.author,
    type: 'comment',
    title: 'New Reply',
    message: `${req.user.username} replied to your comment`,
    relatedUser: req.user._id,
    relatedPost: parentComment.post,
  });

  const populatedReply = await Comment.findById(reply._id).populate('author', 'username email');
  res.status(201).json(new ApiResponse(201, populatedReply, 'Reply created successfully'));
});
