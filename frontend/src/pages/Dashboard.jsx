import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../utils/api';
import {
  Users,
  Briefcase,
  MessageSquare,
  TrendingUp,
  Sparkles,
  Clock,
  UserPlus,
  Check,
  X,
  Bell,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [overview, setOverview] = useState({ recentConversations: [], recentNotifications: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setError('');
    try {
      const [statsRes, activityRes, requestsRes, overviewRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/activity'),
        api.get('/dashboard/pending-requests'),
        api.get('/dashboard/overview'),
      ]);
      setStats(statsRes.data.data);
      setActivity(activityRes.data.data || []);
      setPendingRequests(requestsRes.data.data || []);
      setOverview(overviewRes.data.data || { recentConversations: [], recentNotifications: [] });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard data');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await api.put(`/connections/${requestId}/accept`);
      toast.success('Connection request accepted');
      fetchDashboardData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to accept request'));
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await api.put(`/connections/${requestId}/reject`);
      toast.success('Connection request rejected');
      fetchDashboardData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to reject request'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-44 rounded-3xl skeleton"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl skeleton"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-2xl skeleton"></div>
          <div className="h-64 rounded-2xl skeleton"></div>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="card p-12 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-semibold text-secondary-900">Could not load dashboard</h2>
        <p className="text-secondary-500">{error}</p>
        <button onClick={fetchDashboardData} className="btn btn-primary inline-flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    );
  }

  const statsData = [
    { label: 'Connections', value: stats?.connectionsCount ?? 0, icon: Users, color: 'from-primary-500 to-primary-600' },
    { label: 'Projects', value: stats?.projectsCount ?? 0, icon: Briefcase, color: 'from-emerald-500 to-emerald-600' },
    { label: 'Posts', value: stats?.postsCount ?? 0, icon: MessageSquare, color: 'from-accent-500 to-accent-600' },
    { label: 'Profile Views', value: stats?.profileViews ?? 0, icon: TrendingUp, color: 'from-amber-500 to-amber-600' },
  ];

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Welcome Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-primary-600 to-primary-700 rounded-3xl p-8 text-white shadow-glow">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Sparkles className="w-6 h-6" />
            <span className="text-primary-100 font-medium">Welcome back</span>
          </div>
          <h1 className="text-4xl font-bold mb-2">{user?.username}!</h1>
          <p className="text-primary-100 text-lg">Here's what's happening with your developer network today.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsData.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-6 hover:scale-105 transition-transform duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-secondary-900 mt-2">{stat.value}</p>
                </div>
                <div className={`p-4 rounded-2xl bg-gradient-to-br ${stat.color} shadow-glow`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Activity & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-primary-100 rounded-xl">
              <Clock className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="text-xl font-semibold text-secondary-900">Recent Activity</h2>
          </div>
          {activity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mb-4">
                <Clock className="w-8 h-8 text-secondary-400" />
              </div>
              <p className="text-secondary-500">No recent activity to show.</p>
              <p className="text-sm text-secondary-400 mt-1">Start connecting with developers!</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {activity.map((item, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-xl bg-secondary-50">
                  <div
                    className={`p-2 rounded-lg ${
                      item.type === 'post'
                        ? 'bg-accent-100'
                        : item.type === 'connection'
                        ? 'bg-primary-100'
                        : 'bg-emerald-100'
                    }`}
                  >
                    {item.type === 'post' && <MessageSquare className="w-4 h-4 text-accent-600" />}
                    {item.type === 'connection' && <Users className="w-4 h-4 text-primary-600" />}
                    {item.type === 'project' && <Briefcase className="w-4 h-4 text-emerald-600" />}
                    {!['post', 'connection', 'project'].includes(item.type) && (
                      <Bell className="w-4 h-4 text-primary-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-secondary-600">
                      <span className="font-medium text-secondary-900">{item.user}</span> {item.action}
                    </p>
                    <p className="text-sm text-secondary-500 mt-1 truncate">{item.content}</p>
                    <p className="text-xs text-secondary-400 mt-1">
                      {new Date(item.date).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent-100 rounded-xl">
                <UserPlus className="w-5 h-5 text-accent-600" />
              </div>
              <h2 className="text-xl font-semibold text-secondary-900">Pending Requests</h2>
            </div>
            <Link to="/discover" className="text-sm font-medium text-primary-600 hover:underline">
              Discover
            </Link>
          </div>
          {pendingRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mb-4">
                <UserPlus className="w-8 h-8 text-secondary-400" />
              </div>
              <p className="text-secondary-500">No pending requests.</p>
              <p className="text-sm text-secondary-400 mt-1">Check back later!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <div key={request._id} className="flex items-center justify-between p-3 rounded-xl bg-secondary-50">
                  <Link to={`/profile/${request.requester?._id}`} className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center text-white font-semibold overflow-hidden">
                      {request.requester?.profile?.avatar ? (
                        <img src={request.requester.profile.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        request.requester?.username?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900 hover:text-primary-600">
                        {request.requester?.profile?.fullName || request.requester?.username}
                      </p>
                      <p className="text-sm text-secondary-500">@{request.requester?.username} wants to connect</p>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAcceptRequest(request._id)}
                      className="p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-600 transition-colors"
                      title="Accept"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRejectRequest(request._id)}
                      className="p-2 rounded-lg bg-red-100 hover:bg-red-200 text-red-600 transition-colors"
                      title="Reject"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Messages & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary-600" />
              Recent Messages
            </h2>
            <Link to="/chat" className="text-sm font-medium text-primary-600 hover:underline">
              Open Chat
            </Link>
          </div>
          {overview.recentConversations?.length === 0 ? (
            <p className="text-sm text-secondary-400 py-6 text-center">No recent conversations yet.</p>
          ) : (
            <div className="space-y-3">
              {overview.recentConversations.map((conv) => {
                const others = (conv.participants || []).filter(
                  (p) => p._id !== user?.id && p._id !== user?._id
                );
                const title = conv.isGroup
                  ? conv.groupName
                  : others.map((p) => p.username).join(', ') || 'Conversation';
                return (
                  <Link
                    key={conv._id}
                    to="/chat"
                    state={{ conversationId: conv._id }}
                    className="flex items-center justify-between p-3 rounded-xl bg-secondary-50 hover:bg-secondary-100 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-secondary-900 truncate">{title}</p>
                      <p className="text-xs text-secondary-500 truncate">
                        {conv.lastMessage?.content || 'No messages yet'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-accent-600" />
              Notifications
            </h2>
            <Link to="/notifications" className="text-sm font-medium text-primary-600 hover:underline">
              View All
            </Link>
          </div>
          {overview.recentNotifications?.length === 0 ? (
            <p className="text-sm text-secondary-400 py-6 text-center">You're all caught up!</p>
          ) : (
            <div className="space-y-3">
              {overview.recentNotifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`p-3 rounded-xl border ${
                    notif.isRead ? 'bg-secondary-50 border-secondary-100' : 'bg-primary-50/50 border-primary-200'
                  }`}
                >
                  <p className="text-sm font-medium text-secondary-900">{notif.title}</p>
                  <p className="text-xs text-secondary-600 mt-0.5">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-xl font-semibold text-secondary-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/projects?create=true')}
            className="p-4 rounded-xl border-2 border-dashed border-secondary-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 group"
          >
            <Briefcase className="w-6 h-6 text-secondary-400 group-hover:text-primary-600 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-600 group-hover:text-primary-700">Create Project</p>
          </button>
          <button
            onClick={() => navigate('/feed')}
            className="p-4 rounded-xl border-2 border-dashed border-secondary-200 hover:border-accent-300 hover:bg-accent-50 transition-all duration-200 group"
          >
            <MessageSquare className="w-6 h-6 text-secondary-400 group-hover:text-accent-600 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-600 group-hover:text-accent-700">Write Post</p>
          </button>
          <button
            onClick={() => navigate('/discover')}
            className="p-4 rounded-xl border-2 border-dashed border-secondary-200 hover:border-emerald-300 hover:bg-emerald-50 transition-all duration-200 group"
          >
            <Users className="w-6 h-6 text-secondary-400 group-hover:text-emerald-600 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-600 group-hover:text-emerald-700">Find Developers</p>
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.origin);
              toast.success('Invite link copied to clipboard!');
            }}
            className="p-4 rounded-xl border-2 border-dashed border-secondary-200 hover:border-amber-300 hover:bg-amber-50 transition-all duration-200 group"
          >
            <UserPlus className="w-6 h-6 text-secondary-400 group-hover:text-amber-600 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-600 group-hover:text-amber-700">Invite Friends</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
