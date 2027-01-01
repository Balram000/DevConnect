import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/message.model.js';
import Conversation from '../models/conversation.model.js';
import User from '../models/usermodel.js';
import Notification from '../models/notification.model.js';
import { filterSafeUrls } from '../utils/sanitize.js';

let ioInstance = null;
const onlineUsers = new Map(); // userId -> Set<socketId>

export const getIO = () => ioInstance;

export const getOnlineUserIds = () => Array.from(onlineUsers.keys());

const getCorsOrigins = () => {
  const configured = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
    : [];
  return Array.from(new Set([...configured, 'http://localhost:5173', 'http://localhost:5174', 'http://localhost']));
};

export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: getCorsOrigins(),
      credentials: true,
    },
  });

  ioInstance = io;

  // Authenticate every socket connection via JWT
  io.use(async (socket, next) => {
    try {
      const rawAuth = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
      const token = rawAuth?.startsWith('Bearer ') ? rawAuth.split(' ')[1] : rawAuth;

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password +tokenVersion');

      if (!user) {
        return next(new Error('User not found'));
      }
      if (user.isSuspended) {
        return next(new Error('Account suspended'));
      }

      const tokenVersionInJwt = typeof decoded.tv === 'number' ? decoded.tv : 0;
      const currentTokenVersion = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
      if (tokenVersionInJwt !== currentTokenVersion) {
        return next(new Error('Session expired, please sign in again'));
      }

      socket.userId = user._id.toString();
      socket.username = user.username;
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() }).catch(() => {});
      io.emit('user:online', { userId });
    }
    onlineUsers.get(userId).add(socket.id);

    // Send current online users list to the connected client
    socket.emit('online:users', { userIds: getOnlineUserIds() });

    // Legacy user:join compatibility (always binds to authenticated userId)
    socket.on('user:join', () => {
      socket.emit('online:users', { userIds: getOnlineUserIds() });
    });

    // Join a conversation room (only if participant)
    socket.on('conversation:join', async (conversationId) => {
      try {
        if (!conversationId) return;
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) {
          socket.emit('error', { message: 'Not authorized to join this conversation' });
          return;
        }
        socket.join(conversationId);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Leave a conversation room
    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(conversationId);
      }
    });

    // Send message
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, attachments } = data || {};
        const trimmedContent = typeof content === 'string' ? content.trim() : '';
        const safeAttachments = filterSafeUrls(attachments);
        if (!conversationId || (!trimmedContent && safeAttachments.length === 0)) {
          socket.emit('error', { message: 'Message content is required' });
          return;
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) {
          socket.emit('error', { message: 'Not authorized' });
          return;
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content: trimmedContent || 'Shared an attachment',
          attachments: safeAttachments,
          readBy: [userId],
        });

        conversation.lastMessage = message._id;
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username email')
          .populate('readBy', 'username email');

        // Emit to conversation room and all participants' personal rooms
        io.to(conversationId).emit('message:receive', populatedMessage);

        for (const participantId of conversation.participants) {
          const pId = participantId.toString();
          io.to(`user:${pId}`).emit('conversation:updated', {
            conversationId,
            lastMessage: populatedMessage,
          });

          if (pId !== userId) {
            const notif = await Notification.create({
              recipient: pId,
              type: 'message',
              title: 'New Message',
              message: `${socket.username}: ${trimmedContent.slice(0, 60) || 'Sent an attachment'}`,
              relatedUser: userId,
              relatedConversation: conversationId,
            });
            const populatedNotif = await Notification.findById(notif._id)
              .populate('relatedUser', 'username email');
            io.to(`user:${pId}`).emit('notification:new', populatedNotif);
          }
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Typing indicators (require socket to have joined the authorized conversation room)
    socket.on('typing:start', ({ conversationId } = {}) => {
      if (!conversationId || !socket.rooms.has(conversationId)) return;
      socket.to(conversationId).emit('typing:start', {
        conversationId,
        userId,
        username: socket.username,
      });
    });

    socket.on('typing:stop', ({ conversationId } = {}) => {
      if (!conversationId || !socket.rooms.has(conversationId)) return;
      socket.to(conversationId).emit('typing:stop', {
        conversationId,
        userId,
      });
    });

    // Mark messages as read
    socket.on('message:read', async ({ conversationId } = {}) => {
      try {
        if (!conversationId) return;
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        const isParticipant = conversation.participants.some((p) => p.toString() === userId);
        if (!isParticipant) return;

        await Message.updateMany(
          {
            conversation: conversationId,
            sender: { $ne: userId },
            readBy: { $ne: userId },
          },
          {
            $addToSet: { readBy: userId },
          }
        );

        io.to(conversationId).emit('message:read', {
          userId,
          conversationId,
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() }).catch(() => {});
          io.emit('user:offline', { userId });
        }
      }
    });
  });

  return io;
};
