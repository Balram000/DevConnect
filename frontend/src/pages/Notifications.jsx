import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { EmptyState, ListSkeleton } from '../components/ui';
import toast from 'react-hot-toast';
import { Bell, Check, CheckCheck, Trash2, ArrowUpRight } from 'lucide-react';

const getNotificationTarget = (n) => {
  if (n.relatedConversation) {
    return { path: '/chat', state: { conversationId: n.relatedConversation._id || n.relatedConversation } };
  }
  if (n.relatedProject) {
    return { path: `/projects/${n.relatedProject._id || n.relatedProject}` };
  }
  if (n.relatedVideo) {
    return { path: '/reels' };
  }
  if (n.relatedPost || n.relatedStory) {
    return { path: '/feed' };
  }
  if (n.relatedUser) {
    return { path: `/profile/${n.relatedUser._id || n.relatedUser}` };
  }
  return null;
};

const Notifications = () => {
  const { setUnreadNotifications, refreshUnreadCount } = useSocket();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [unreadOnly]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications', {
        params: { limit: 50, ...(unreadOnly ? { unreadOnly: 'true' } : {}) },
      });
      setNotifications(res.data.data.data || []);
      refreshUnreadCount();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadNotifications((prev) => Math.max(0, prev - 1));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to mark as read'));
    }
  };

  const handleOpenNotification = async (n) => {
    if (!n.isRead) {
      await handleMarkRead(n._id);
    }
    const target = getNotificationTarget(n);
    if (target) {
      navigate(target.path, target.state ? { state: target.state } : undefined);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to mark all as read'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      refreshUnreadCount();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete notification'));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">Notifications</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">Stay updated with connections, projects, and activity</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setUnreadOnly(!unreadOnly)}
            className={`btn text-sm ${unreadOnly ? 'btn-primary' : 'btn-secondary'}`}
          >
            {unreadOnly ? 'Showing Unread' : 'Unread Only'}
          </button>
          <button onClick={handleMarkAllRead} className="btn btn-secondary text-sm flex items-center gap-2">
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <ListSkeleton count={3} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications found"
          description={unreadOnly ? 'You have no unread notifications.' : 'Activity alerts will appear here.'}
        />
      ) : (
        <div className="card divide-y divide-secondary-100 dark:divide-secondary-800 overflow-hidden">
          {notifications.map((n) => {
            const hasTarget = Boolean(getNotificationTarget(n));
            return (
              <div
                key={n._id}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                  !n.isRead ? 'bg-primary-50/40 dark:bg-primary-950/30' : ''
                } ${hasTarget ? 'hover:bg-secondary-50 dark:hover:bg-secondary-800/40' : ''}`}
              >
                <div
                  onClick={() => hasTarget && handleOpenNotification(n)}
                  className={hasTarget ? 'cursor-pointer flex-1' : 'flex-1'}
                >
                  <div className="flex items-center gap-2">
                    <span className="badge badge-primary text-[11px] capitalize">{n.type}</span>
                    <span className="font-semibold text-secondary-900 dark:text-white text-sm">{n.title}</span>
                    {!n.isRead && <span className="w-2 h-2 bg-primary-600 dark:bg-primary-400 rounded-full"></span>}
                    {hasTarget && <ArrowUpRight className="w-3.5 h-3.5 text-secondary-400" />}
                  </div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-300 mt-1">{n.message}</p>
                  <p className="text-xs text-secondary-400 dark:text-secondary-500 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkRead(n._id)}
                      className="p-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded-lg"
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(n._id)}
                    className="p-2 text-secondary-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg"
                    title="Delete"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
