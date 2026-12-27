import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';

const Notifications = () => {
  const { setUnreadNotifications, refreshUnreadCount } = useSocket();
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
          <h1 className="text-3xl font-bold text-secondary-900">Notifications</h1>
          <p className="text-secondary-500 mt-1">Stay updated with connections, projects, and activity</p>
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

      <div className="card divide-y divide-secondary-100">
        {loading ? (
          <div className="p-8 text-center text-secondary-500">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
            <p className="text-secondary-500">No notifications found</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-primary-50/40' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="badge badge-primary text-[11px] capitalize">{n.type}</span>
                  <span className="font-semibold text-secondary-900 text-sm">{n.title}</span>
                  {!n.isRead && <span className="w-2 h-2 bg-primary-600 rounded-full"></span>}
                </div>
                <p className="text-sm text-secondary-600 mt-1">{n.message}</p>
                <p className="text-xs text-secondary-400 mt-1">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {!n.isRead && (
                  <button
                    onClick={() => handleMarkRead(n._id)}
                    className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(n._id)}
                  className="p-2 text-secondary-400 hover:text-red-600 rounded-lg"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
