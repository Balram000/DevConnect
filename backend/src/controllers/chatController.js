import Conversation from '../models/conversation.model.js';
import Message from '../models/message.model.js';
import Profile from '../models/profile.model.js';
import User from '../models/usermodel.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getIO } from '../sockets/index.js';
import { createNotification } from '../utils/notify.js';
import { filterSafeUrls } from '../utils/sanitize.js';

const attachParticipantProfiles = async (conversations, currentUserId) => {
  const userIds = new Set();
  for (const conv of conversations) {
    for (const p of conv.participants || []) {
      if (p?._id) userIds.add(p._id.toString());
    }
  }
  const profiles = await Profile.find({ user: { $in: Array.from(userIds) } }).select('user fullName avatar');
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const convIds = conversations.map((c) => c._id);
  const unreadAgg = await Message.aggregate([
    {
      $match: {
        conversation: { $in: convIds },
        sender: { $ne: currentUserId },
        readBy: { $ne: currentUserId },
      },
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  const unreadMap = new Map(unreadAgg.map((u) => [u._id.toString(), u.count]));

  return conversations.map((conv) => {
    const obj = conv.toObject ? conv.toObject() : conv;
    obj.participants = (obj.participants || []).map((p) =>
      p?._id ? { ...p, profile: profileMap.get(p._id.toString()) || null } : p
    );
    obj.unreadCount = unreadMap.get(obj._id.toString()) || 0;
    return obj;
  });
};

// @desc    Get my conversations
// @route   GET /api/v1/chat/conversations
// @access  Private
export const getMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id,
  })
    .populate('participants', 'username email isOnline lastSeen')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'username email' },
    })
    .populate('createdBy', 'username email')
    .sort({ updatedAt: -1 });

  const enriched = await attachParticipantProfiles(conversations, req.user._id);
  res.status(200).json(new ApiResponse(200, enriched, 'Conversations fetched successfully'));
});

// @desc    Create conversation
// @route   POST /api/v1/chat/conversations
// @access  Private
export const createConversation = asyncHandler(async (req, res) => {
  const { participantIds = [], isGroup = false, groupName = '', groupAvatar = '' } = req.body;

  const uniqueOtherIds = Array.from(
    new Set(
      (Array.isArray(participantIds) ? participantIds : [])
        .map((id) => String(id))
        .filter((id) => id && id !== req.user._id.toString())
    )
  );

  if (uniqueOtherIds.length === 0) {
    return res.status(400).json(new ApiResponse(400, null, 'At least one other participant is required'));
  }

  if (isGroup && !groupName.trim()) {
    return res.status(400).json(new ApiResponse(400, null, 'Group name is required for group chats'));
  }

  const validUsers = await User.find({
    _id: { $in: uniqueOtherIds },
    isSuspended: { $ne: true },
  }).select('_id blockedUsers');
  if (validUsers.length !== uniqueOtherIds.length) {
    return res.status(400).json(new ApiResponse(400, null, 'One or more participants are invalid'));
  }

  const myBlocked = new Set((req.user.blockedUsers || []).map((id) => id.toString()));
  const blocked = validUsers.some(
    (u) =>
      myBlocked.has(u._id.toString()) ||
      (u.blockedUsers || []).some((id) => id.toString() === req.user._id.toString())
  );
  if (blocked) {
    return res.status(403).json(new ApiResponse(403, null, 'Cannot start conversation with blocked user'));
  }

  // Reuse existing 1-to-1 conversation
  if (!isGroup && uniqueOtherIds.length === 1) {
    const existingConversation = await Conversation.findOne({
      participants: { $all: [req.user._id, uniqueOtherIds[0]], $size: 2 },
      isGroup: false,
    })
      .populate('participants', 'username email isOnline lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'username email' },
      })
      .populate('createdBy', 'username email');

    if (existingConversation) {
      const [enriched] = await attachParticipantProfiles([existingConversation], req.user._id);
      return res.status(200).json(new ApiResponse(200, enriched, 'Conversation already exists'));
    }
  }

  const conversation = await Conversation.create({
    participants: [req.user._id, ...uniqueOtherIds],
    isGroup: Boolean(isGroup),
    groupName: isGroup ? groupName.trim() : '',
    groupAvatar: groupAvatar || '',
    createdBy: req.user._id,
  });

  const populatedConversation = await Conversation.findById(conversation._id)
    .populate('participants', 'username email isOnline lastSeen')
    .populate('createdBy', 'username email');

  const [enriched] = await attachParticipantProfiles([populatedConversation], req.user._id);
  res.status(201).json(new ApiResponse(201, enriched, 'Conversation created successfully'));
});

// @desc    Get conversation messages
// @route   GET /api/v1/chat/conversations/:conversationId/messages
// @access  Private
export const getConversationMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return res.status(404).json(new ApiResponse(404, null, 'Conversation not found'));
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const skip = (page - 1) * limit;
  const total = await Message.countDocuments({ conversation: conversationId });
  const messagesDesc = await Message.find({ conversation: conversationId })
    .populate('sender', 'username email')
    .populate('readBy', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Return in chronological order (oldest -> newest) for chat view
  const messages = messagesDesc.reverse();

  res.status(200).json(new ApiResponse(200, { messages, total, page, limit }, 'Messages fetched successfully'));
});

// @desc    Send message (REST API + real-time emit)
// @route   POST /api/v1/chat/conversations/:conversationId/messages
// @access  Private
export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { content, attachments } = req.body;

  const trimmedContent = typeof content === 'string' ? content.trim() : '';
  const safeAttachments = filterSafeUrls(attachments);
  if (!trimmedContent && safeAttachments.length === 0) {
    return res.status(400).json(new ApiResponse(400, null, 'Message content is required'));
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return res.status(404).json(new ApiResponse(404, null, 'Conversation not found'));
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  const message = await Message.create({
    conversation: conversationId,
    sender: req.user._id,
    content: trimmedContent || 'Shared an attachment',
    attachments: safeAttachments,
    readBy: [req.user._id],
  });

  conversation.lastMessage = message._id;
  await conversation.save();

  const populatedMessage = await Message.findById(message._id)
    .populate('sender', 'username email')
    .populate('readBy', 'username email');

  const io = getIO();
  if (io) {
    io.to(conversationId).emit('message:receive', populatedMessage);
  }

  for (const participantId of conversation.participants) {
    if (participantId.toString() !== req.user._id.toString()) {
      if (io) {
        io.to(`user:${participantId.toString()}`).emit('conversation:updated', {
          conversationId,
          lastMessage: populatedMessage,
        });
      }
      await createNotification({
        recipient: participantId,
        type: 'message',
        title: 'New Message',
        message: `${req.user.username}: ${trimmedContent.slice(0, 60) || 'Sent an attachment'}`,
        relatedUser: req.user._id,
        relatedConversation: conversation._id,
      });
    }
  }

  res.status(201).json(new ApiResponse(201, populatedMessage, 'Message sent successfully'));
});

// @desc    Mark messages as read
// @route   PUT /api/v1/chat/conversations/:conversationId/read
// @access  Private
export const markAsRead = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return res.status(404).json(new ApiResponse(404, null, 'Conversation not found'));
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized'));
  }

  await Message.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    },
    {
      $addToSet: { readBy: req.user._id },
    }
  );

  const io = getIO();
  if (io) {
    io.to(conversationId).emit('message:read', {
      userId: req.user._id.toString(),
      conversationId,
    });
  }

  res.status(200).json(new ApiResponse(200, null, 'Messages marked as read'));
});
