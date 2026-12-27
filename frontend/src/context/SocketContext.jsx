import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import api, { SOCKET_URL } from '../utils/api';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [latestNotification, setLatestNotification] = useState(null);

  const refreshUnreadCount = useCallback(async () => {
    if (!token) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadNotifications(res.data.data?.count || 0);
    } catch {
      // Ignore transient errors
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      refreshUnreadCount();

      const newSocket = io(SOCKET_URL, {
        auth: { token },
        withCredentials: true,
        transports: ['websocket', 'polling'],
      });

      newSocket.on('connect', () => {
        newSocket.emit('user:join');
      });

      newSocket.on('online:users', ({ userIds }) => {
        setOnlineUsers(new Set(userIds || []));
      });

      newSocket.on('user:online', ({ userId }) => {
        if (!userId) return;
        setOnlineUsers((prev) => new Set([...prev, userId]));
      });

      newSocket.on('user:offline', ({ userId }) => {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          next.delete(userId);
          return next;
        });
      });

      newSocket.on('notification:new', (notification) => {
        setUnreadNotifications((prev) => prev + 1);
        setLatestNotification(notification);
        if (notification?.title) {
          toast(notification.message || notification.title, {
            icon: '🔔',
            duration: 3500,
          });
        }
      });

      setSocket(newSocket);

      return () => {
        newSocket.disconnect();
        setSocket(null);
      };
    } else {
      setSocket(null);
      setOnlineUsers(new Set());
      setUnreadNotifications(0);
    }
  }, [user?.id, token, refreshUnreadCount]);

  const value = {
    socket,
    onlineUsers,
    unreadNotifications,
    setUnreadNotifications,
    refreshUnreadCount,
    latestNotification,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
