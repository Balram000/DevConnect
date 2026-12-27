import Notification from '../models/notification.model.js';
import { getIO } from '../sockets/index.js';

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  relatedUser,
  relatedPost,
  relatedProject,
  relatedConversation,
}) => {
  if (!recipient) return null;
  if (relatedUser && recipient.toString() === relatedUser.toString()) {
    return null;
  }

  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedUser,
    relatedPost,
    relatedProject,
    relatedConversation,
  });

  const populated = await Notification.findById(notification._id)
    .populate('relatedUser', 'username email')
    .populate('relatedPost', 'content')
    .populate('relatedProject', 'title');

  const io = getIO();
  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', populated);
  }

  return populated;
};
