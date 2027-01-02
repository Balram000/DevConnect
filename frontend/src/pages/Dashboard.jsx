import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../utils/api';
import { ErrorState, EmptyState, Avatar, ShortVideosStrip, Skeleton } from '../components/ui';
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
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [overview, setOverview] = useState({
    recentConversations: [],
    recentNotifications: [],
    unreadMessagesCount: 0,
    profileCompletion: null,
    suggestedDevelopers: [],
    trendingProjects: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connectingIds, setConnectingIds] = useState({});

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
      setOverview(
        overviewRes.data.data || {
          recentConversations: [],
          recentNotifications: [],
          unreadMessagesCount: 0,
          profileCompletion: null,
          suggestedDevelopers: [],
          trendingProjects: [],
        }
      );
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard data');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickConnect = async (targetUserId) => {
    setConnectingIds((prev) => ({ ...prev, [targetUserId]: true }));
    try {
      await api.post(`/connections/${targetUserId}/request`);
      toast.success('Connection request sent');
      fetchDashboardData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send request'));
    } finally {
      setConnectingIds((prev) => ({ ...prev, [targetUserId]: false }));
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
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <ErrorState
        title="Could not load dashboard"
        message={error}
        onRetry={fetchDashboardData}
      />
    );
  }

  const statsData = [
    { label: 'Connections', value: stats?.connectionsCount ?? 0, icon: Users, color: 'bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400' },
    { label: 'Projects', value: stats?.projectsCount ?? 0, icon: Briefcase, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
    { label: 'Posts', value: stats?.postsCount ?? 0, icon: MessageSquare, color: 'bg-accent-50 text-accent-600 dark:bg-accent-950/60 dark:text-accent-400' },
    { label: 'Profile Views', value: stats?.profileViews ?? 0, icon: TrendingUp, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
  ];

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Welcome Section */}
      <div className="card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400 mb-2">
            <Sparkles className="w-4 h-4" />
            <span>Welcome back</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-secondary-900 dark:text-white">
            {user?.username}!
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1.5">
            Here&apos;s what&apos;s happening across your developer network today.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={() => navigate('/projects?create=true')} className="btn btn-primary">
            New Project
          </button>
          <button onClick={() => navigate('/feed')} className="btn btn-secondary">
            Write Post
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statsData.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500 dark:text-secondary-400">{stat.label}</p>
                  <p className="text-3xl font-bold text-secondary-900 dark:text-white mt-1.5">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Profile Completion Indicator */}
      {overview.profileCompletion && overview.profileCompletion.percentage < 100 && (
        <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-secondary-900 dark:text-white">
                Complete your developer profile
              </span>
              <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                {overview.profileCompletion.percentage}%
              </span>
            </div>
            <div className="h-2 w-full bg-secondary-100 dark:bg-secondary-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-600 dark:bg-primary-500 rounded-full transition-all duration-300"
                style={{ width: `${overview.profileCompletion.percentage}%` }}
              />
            </div>
            {overview.profileCompletion.missingFields?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {overview.profileCompletion.missingFields.slice(0, 4).map((item) => (
                  <span key={item.key} className="badge badge-primary text-[11px]">
                    + {item.label}
                  </span>
                ))}
              </div>
            )}
          </div>
          <Link to="/profile" className="btn btn-secondary whitespace-nowrap">
            Update Profile
          </Link>
        </div>
      )}

      {/* Activity & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-primary-50 dark:bg-primary-950/60 rounded-xl">
              <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Recent Activity</h2>
          </div>
          {activity.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No recent activity to show"
              description="Start connecting with developers or sharing posts!"
            />
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {activity.map((item, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-xl surface-muted">
                  <div
                    className={`p-2 rounded-lg ${
                      item.type === 'post'
                        ? 'bg-accent-100 dark:bg-accent-950/60'
                        : item.type === 'connection'
                        ? 'bg-primary-100 dark:bg-primary-950/60'
                        : 'bg-emerald-100 dark:bg-emerald-950/60'
                    }`}
                  >
                    {item.type === 'post' && <MessageSquare className="w-4 h-4 text-accent-600 dark:text-accent-400" />}
                    {item.type === 'connection' && <Users className="w-4 h-4 text-primary-600 dark:text-primary-400" />}
                    {item.type === 'project' && <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    {!['post', 'connection', 'project'].includes(item.type) && (
                      <Bell className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-secondary-600 dark:text-secondary-300">
                      <span className="font-medium text-secondary-900 dark:text-white">{item.user}</span> {item.action}
                    </p>
                    <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-0.5 truncate">{item.content}</p>
                    <p className="text-xs text-secondary-400 dark:text-secondary-500 mt-1">
                      {new Date(item.date).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent-50 dark:bg-accent-950/60 rounded-xl">
                <UserPlus className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              </div>
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Pending Requests</h2>
            </div>
            <Link to="/discover" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              Discover
            </Link>
          </div>
          {pendingRequests.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title="No pending requests"
              description="New connection requests will appear here."
            />
          ) : (
            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <div key={request._id} className="flex items-center justify-between p-3 rounded-xl surface-muted">
                  <Link to={`/profile/${request.requester?._id}`} className="flex items-center gap-3">
                    <Avatar
                      src={request.requester?.profile?.avatar}
                      name={request.requester?.profile?.fullName || request.requester?.username}
                      size="sm"
                    />
                    <div>
                      <p className="font-medium text-secondary-900 dark:text-white hover:text-primary-600">
                        {request.requester?.profile?.fullName || request.requester?.username}
                      </p>
                      <p className="text-sm text-secondary-500 dark:text-secondary-400">@{request.requester?.username} wants to connect</p>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAcceptRequest(request._id)}
                      className="p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 transition-colors"
                      title="Accept"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRejectRequest(request._id)}
                      className="p-2 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-950/70 dark:hover:bg-red-900 text-red-700 dark:text-red-300 transition-colors"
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
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              Recent Messages
              {overview.unreadMessagesCount > 0 && (
                <span className="badge badge-primary">{overview.unreadMessagesCount} unread</span>
              )}
            </h2>
            <Link to="/chat" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              Open Chat
            </Link>
          </div>
          {overview.recentConversations?.length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500 py-6 text-center">No recent conversations yet.</p>
          ) : (
            <div className="space-y-2.5">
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
                    className="flex items-center justify-between p-3 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-secondary-900 dark:text-white truncate">{title}</p>
                      <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate">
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
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              Notifications
            </h2>
            <Link to="/notifications" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              View All
            </Link>
          </div>
          {overview.recentNotifications?.length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500 py-6 text-center">You&apos;re all caught up!</p>
          ) : (
            <div className="space-y-2.5">
              {overview.recentNotifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`p-3 rounded-xl border ${
                    notif.isRead
                      ? 'surface-muted'
                      : 'bg-primary-50/60 dark:bg-primary-950/30 border-primary-200 dark:border-primary-800/60'
                  }`}
                >
                  <p className="text-sm font-medium text-secondary-900 dark:text-white">{notif.title}</p>
                  <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-0.5">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Suggested Developers & Trending Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              Suggested Developers
            </h2>
            <Link to="/discover" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              Explore All
            </Link>
          </div>
          {(overview.suggestedDevelopers || []).length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500 py-6 text-center">
              No new developer suggestions right now.
            </p>
          ) : (
            <div className="space-y-3">
              {overview.suggestedDevelopers.map((dev) => {
                const uid = dev.user?._id;
                return (
                  <div key={dev._id} className="flex items-center justify-between gap-3 p-3 rounded-xl surface-muted">
                    <Link to={`/profile/${uid}`} className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={dev.avatar}
                        name={dev.fullName || dev.user?.username}
                        online={Boolean(dev.user?.isOnline)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-secondary-900 dark:text-white truncate">
                            {dev.fullName || dev.user?.username}
                          </p>
                          {dev.matchPercent > 0 && (
                            <span className="badge badge-success text-[10px]">{dev.matchPercent}% match</span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(dev.skills || []).slice(0, 3).map((s, idx) => (
                            <span key={idx} className="text-[11px] text-secondary-500 dark:text-secondary-400">
                              #{s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Link>
                    <button
                      onClick={() => handleQuickConnect(uid)}
                      disabled={connectingIds[uid]}
                      className="btn btn-secondary text-xs py-1.5 px-3 whitespace-nowrap"
                    >
                      {connectingIds[uid] ? 'Sending...' : 'Connect'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Trending Projects
            </h2>
            <Link to="/projects" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              Browse Projects
            </Link>
          </div>
          {(overview.trendingProjects || []).length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500 py-6 text-center">
              No active projects yet. Launch the first one!
            </p>
          ) : (
            <div className="space-y-3">
              {overview.trendingProjects.map((proj) => (
                <Link
                  key={proj._id}
                  to={`/projects/${proj._id}`}
                  className="block p-3 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm text-secondary-900 dark:text-white truncate">{proj.title}</p>
                    <span className="badge badge-accent text-[11px]">{proj.category}</span>
                  </div>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 line-clamp-1 mt-1">
                    {proj.description}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-secondary-500 dark:text-secondary-400">
                    <span>by @{proj.owner?.username}</span>
                    <span>{proj.members?.length || 1} member(s)</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Short Videos Preview */}
      <ShortVideosStrip section="all" title="Community Short Videos" />

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/projects?create=true')}
            className="p-4 rounded-xl border border-dashed border-secondary-300 dark:border-secondary-700 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-primary-50/60 dark:hover:bg-primary-950/30 transition-all duration-150 group"
          >
            <Briefcase className="w-5 h-5 text-secondary-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-700 dark:text-secondary-300 group-hover:text-primary-700 dark:group-hover:text-primary-300">Create Project</p>
          </button>
          <button
            onClick={() => navigate('/feed')}
            className="p-4 rounded-xl border border-dashed border-secondary-300 dark:border-secondary-700 hover:border-accent-400 dark:hover:border-accent-500 hover:bg-accent-50/60 dark:hover:bg-accent-950/30 transition-all duration-150 group"
          >
            <MessageSquare className="w-5 h-5 text-secondary-400 group-hover:text-accent-600 dark:group-hover:text-accent-400 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-700 dark:text-secondary-300 group-hover:text-accent-700 dark:group-hover:text-accent-300">Write Post</p>
          </button>
          <button
            onClick={() => navigate('/discover')}
            className="p-4 rounded-xl border border-dashed border-secondary-300 dark:border-secondary-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition-all duration-150 group"
          >
            <Users className="w-5 h-5 text-secondary-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-700 dark:text-secondary-300 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">Find Developers</p>
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.origin);
              toast.success('Invite link copied to clipboard!');
            }}
            className="p-4 rounded-xl border border-dashed border-secondary-300 dark:border-secondary-700 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/60 dark:hover:bg-amber-950/30 transition-all duration-150 group"
          >
            <UserPlus className="w-5 h-5 text-secondary-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 mb-2 mx-auto" />
            <p className="text-sm font-medium text-secondary-700 dark:text-secondary-300 group-hover:text-amber-700 dark:group-hover:text-amber-300">Invite Friends</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
