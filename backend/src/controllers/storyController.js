import Story from '../models/story.model.js';
import StoryView from '../models/storyView.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

const getBlockedAuthorIds = async (user) => {
  const blockedByUsers = await User.find({ blockedUsers: user._id }).distinct('_id');
  return [...(user.blockedUsers || []), ...blockedByUsers];
};

// @desc    Create a 24h developer story
// @route   POST /api/v1/stories
// @access  Private
export const createStory = asyncHandler(async (req, res) => {
  const { mediaUrl, mediaPublicId = '', mediaType, caption = '', duration } = req.body;

  const story = await Story.create({
    author: req.user._id,
    mediaUrl,
    mediaPublicId,
    mediaType,
    caption,
    duration: duration ? Number(duration) : mediaType === 'video' ? 15 : 5,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const populated = await Story.findById(story._id).populate('author', 'username email');
  const profile = await Profile.findOne({ user: req.user._id }).select('fullName avatar');
  const obj = populated.toObject();
  obj.author.profile = profile || null;
  obj.hasViewed = true;

  res.status(201).json(new ApiResponse(201, obj, 'Story published successfully'));
});

// @desc    Get active stories grouped by author (own story first, unseen before seen)
// @route   GET /api/v1/stories
// @access  Private
export const getActiveStories = asyncHandler(async (req, res) => {
  const now = new Date();
  const excludedAuthors = await getBlockedAuthorIds(req.user);
  const filter = { expiresAt: { $gt: now } };
  if (excludedAuthors.length > 0) {
    filter.author = { $nin: excludedAuthors };
  }

  const stories = await Story.find(filter)
    .populate('author', 'username email')
    .populate('reactions.user', 'username')
    .sort({ createdAt: 1 });

  if (stories.length === 0) {
    return res.status(200).json(new ApiResponse(200, [], 'Active stories fetched'));
  }

  const storyIds = stories.map((s) => s._id);
  const authorIds = [...new Set(stories.map((s) => s.author?._id?.toString()).filter(Boolean))];

  const [views, profiles] = await Promise.all([
    StoryView.find({ story: { $in: storyIds }, viewer: req.user._id }).select('story'),
    Profile.find({ user: { $in: authorIds } }).select('user fullName avatar headline'),
  ]);

  const viewedSet = new Set(views.map((v) => v.story.toString()));
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));
  const currentUserId = req.user._id.toString();

  const groupMap = new Map();
  for (const s of stories) {
    const obj = s.toObject();
    const authorId = obj.author?._id?.toString();
    if (!authorId) continue;
    const isOwn = authorId === currentUserId;
    const hasViewed = isOwn || viewedSet.has(obj._id.toString());

    // Keep replies private to story owner and reply sender
    obj.replies = (obj.replies || []).filter(
      (r) => isOwn || r.sender?.toString() === currentUserId
    );
    obj.hasViewed = hasViewed;

    if (!groupMap.has(authorId)) {
      groupMap.set(authorId, {
        author: {
          ...obj.author,
          profile: profileMap.get(authorId) || null,
        },
        isOwn,
        hasUnseen: !hasViewed,
        latestAt: obj.createdAt,
        stories: [],
      });
    }

    const group = groupMap.get(authorId);
    group.stories.push(obj);
    if (!hasViewed) group.hasUnseen = true;
    if (obj.createdAt > group.latestAt) group.latestAt = obj.createdAt;
  }

  const groups = Array.from(groupMap.values()).sort((a, b) => {
    if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return new Date(b.latestAt) - new Date(a.latestAt);
  });

  res.status(200).json(new ApiResponse(200, groups, 'Active stories fetched'));
});

// @desc    Record a unique view on a story
// @route   POST /api/v1/stories/:id/view
// @access  Private
export const viewStory = asyncHandler(async (req, res) => {
  const story = await Story.findOne({ _id: req.params.id, expiresAt: { $gt: new Date() } });
  if (!story) {
    return res.status(404).json(new ApiResponse(404, null, 'Story not found or expired'));
  }

  const isOwner = story.author.toString() === req.user._id.toString();
  if (!isOwner) {
    try {
      await StoryView.create({ story: story._id, viewer: req.user._id });
      story.viewsCount += 1;
      await story.save();
    } catch (err) {
      // Duplicate key (11000) means user already viewed this story
      if (err?.code !== 11000) throw err;
    }
  }

  res.status(200).json(
    new ApiResponse(200, { storyId: story._id, viewsCount: story.viewsCount }, 'Story view recorded')
  );
});

// @desc    Get viewers list for own story
// @route   GET /api/v1/stories/:id/viewers
// @access  Private (Owner only)
export const getStoryViewers = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) {
    return res.status(404).json(new ApiResponse(404, null, 'Story not found'));
  }
  if (story.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to view story viewers'));
  }

  const views = await StoryView.find({ story: story._id })
    .populate('viewer', 'username email')
    .sort({ viewedAt: -1 })
    .limit(100);

  const viewerIds = views.map((v) => v.viewer?._id).filter(Boolean);
  const profiles = await Profile.find({ user: { $in: viewerIds } }).select('user fullName avatar');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const data = views.map((v) => ({
    _id: v._id,
    viewedAt: v.viewedAt,
    viewer: {
      ...v.viewer.toObject(),
      profile: profileMap.get(v.viewer._id.toString()) || null,
    },
  }));

  res.status(200).json(new ApiResponse(200, data, 'Story viewers fetched'));
});

// @desc    React to a story (replaces user's previous reaction)
// @route   POST /api/v1/stories/:id/react
// @access  Private
export const reactToStory = asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  const story = await Story.findOne({ _id: req.params.id, expiresAt: { $gt: new Date() } });
  if (!story) {
    return res.status(404).json(new ApiResponse(404, null, 'Story not found or expired'));
  }

  const userIdStr = req.user._id.toString();
  const existingIdx = story.reactions.findIndex((r) => r.user.toString() === userIdStr);

  if (existingIdx >= 0 && story.reactions[existingIdx].emoji === emoji) {
    // Toggle off identical reaction
    story.reactions.splice(existingIdx, 1);
  } else {
    if (existingIdx >= 0) {
      story.reactions[existingIdx].emoji = emoji;
      story.reactions[existingIdx].createdAt = new Date();
    } else {
      story.reactions.push({ user: req.user._id, emoji });
    }

    if (story.author.toString() !== userIdStr) {
      await createNotification({
        recipient: story.author,
        type: 'story_reaction',
        title: 'Story Reaction',
        message: `${req.user.username} reacted ${emoji} to your story`,
        relatedUser: req.user._id,
        relatedStory: story._id,
      });
    }
  }

  await story.save();
  res.status(200).json(new ApiResponse(200, { reactions: story.reactions }, 'Story reaction updated'));
});

// @desc    Reply to a story
// @route   POST /api/v1/stories/:id/reply
// @access  Private
export const replyToStory = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const story = await Story.findOne({ _id: req.params.id, expiresAt: { $gt: new Date() } });
  if (!story) {
    return res.status(404).json(new ApiResponse(404, null, 'Story not found or expired'));
  }

  story.replies.push({ sender: req.user._id, message });
  await story.save();

  if (story.author.toString() !== req.user._id.toString()) {
    await createNotification({
      recipient: story.author,
      type: 'story_reply',
      title: 'Story Reply',
      message: `${req.user.username} replied to your story: ${message.slice(0, 60)}`,
      relatedUser: req.user._id,
      relatedStory: story._id,
    });
  }

  const createdReply = story.replies[story.replies.length - 1];
  res.status(201).json(new ApiResponse(201, createdReply, 'Reply sent'));
});

// @desc    Delete own story
// @route   DELETE /api/v1/stories/:id
// @access  Private (Owner or Admin)
export const deleteStory = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) {
    return res.status(404).json(new ApiResponse(404, null, 'Story not found'));
  }

  if (story.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to delete this story'));
  }

  await StoryView.deleteMany({ story: story._id });
  await story.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Story deleted successfully'));
});
