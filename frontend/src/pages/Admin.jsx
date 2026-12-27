import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
import { EmptyState, Skeleton } from '../components/ui';
import {
  Users,
  FileText,
  Briefcase,
  AlertTriangle,
  Shield,
  TrendingUp,
  Activity,
  Clock,
  Ban,
  CheckCircle,
  Trash2,
  Check,
  X,
} from 'lucide-react';

const Admin = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [posts, setPosts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatsAndActivity();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    else if (activeTab === 'reports') fetchReports();
    else if (activeTab === 'content') fetchContent();
  }, [activeTab]);

  const fetchStatsAndActivity = async () => {
    setLoading(true);
    try {
      const [statsRes, actRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/activity'),
      ]);
      setStats(statsRes.data.data);
      setActivity(actRes.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load admin dashboard'));
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.data.users || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load users'));
    }
  };

  const fetchReports = async () => {
    try {
      const res = await api.get('/admin/reports');
      setReports(res.data.data.reports || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load reports'));
    }
  };

  const fetchContent = async () => {
    try {
      const [postsRes, projectsRes] = await Promise.all([
        api.get('/admin/posts'),
        api.get('/admin/projects'),
      ]);
      setPosts(postsRes.data.data.posts || []);
      setProjects(projectsRes.data.data.projects || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load content'));
    }
  };

  const handleToggleSuspend = async (user) => {
    try {
      if (user.isSuspended) {
        await api.put(`/admin/users/${user._id}/activate`);
        toast.success('User activated');
      } else {
        await api.put(`/admin/users/${user._id}/suspend`);
        toast.success('User suspended');
      }
      fetchUsers();
      fetchStatsAndActivity();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Action failed'));
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Permanently delete this user and all their content?')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success('User deleted');
      fetchUsers();
      fetchStatsAndActivity();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete user'));
    }
  };

  const handleReportAction = async (reportId, action) => {
    try {
      await api.put(`/admin/reports/${reportId}/${action}`);
      toast.success(`Report ${action}d`);
      fetchReports();
      fetchStatsAndActivity();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update report'));
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await api.delete(`/admin/posts/${postId}`);
      toast.success('Post removed');
      fetchContent();
      fetchStatsAndActivity();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete post'));
    }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      await api.delete(`/admin/projects/${projectId}`);
      toast.success('Project removed');
      fetchContent();
      fetchStatsAndActivity();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers || 0, icon: Users, color: 'bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400' },
    { label: 'Total Posts', value: stats?.totalPosts || 0, icon: FileText, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
    { label: 'Total Projects', value: stats?.totalProjects || 0, icon: Briefcase, color: 'bg-accent-50 text-accent-600 dark:bg-accent-950/60 dark:text-accent-400' },
    { label: 'Pending Reports', value: stats?.totalReports || 0, icon: AlertTriangle, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
  ];

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center shadow-soft">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-secondary-500 dark:text-secondary-400 mt-0.5">Manage users, reports, and platform content</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-secondary-900 p-1 rounded-xl border border-secondary-200 dark:border-secondary-800">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'users', label: 'Users' },
            { id: 'reports', label: 'Reports' },
            { id: 'content', label: 'Moderation' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id ? 'bg-primary-600 text-white' : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat) => {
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

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-5">Quick Actions</h2>
              <div className="space-y-3">
                <button
                  onClick={() => setActiveTab('users')}
                  className="w-full btn btn-secondary flex items-center gap-3 justify-start"
                >
                  <Users className="w-5 h-5" />
                  Manage Users
                </button>
                <button
                  onClick={() => setActiveTab('reports')}
                  className="w-full btn btn-secondary flex items-center gap-3 justify-start"
                >
                  <AlertTriangle className="w-5 h-5" />
                  View Reports ({stats?.totalReports || 0})
                </button>
                <button
                  onClick={() => setActiveTab('content')}
                  className="w-full btn btn-secondary flex items-center gap-3 justify-start"
                >
                  <FileText className="w-5 h-5" />
                  Moderate Content
                </button>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center gap-3 mb-5">
                <div className="p-2 bg-accent-50 dark:bg-accent-950/60 rounded-xl">
                  <Activity className="w-5 h-5 text-accent-600 dark:text-accent-400" />
                </div>
                <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Recent Platform Activity</h2>
              </div>
              {activity.length === 0 ? (
                <EmptyState icon={Clock} title="No recent activity recorded" />
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {activity.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl surface-muted flex justify-between items-center gap-3">
                      <p className="text-sm text-secondary-700 dark:text-secondary-300">
                        <span className="font-semibold text-secondary-900 dark:text-white">@{item.user}</span> {item.action}
                      </p>
                      <span className="text-xs text-secondary-400 dark:text-secondary-500 whitespace-nowrap">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl">
                <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Platform Overview & Analytics</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl surface-muted">
                <p className="text-sm text-secondary-500 dark:text-secondary-400 mb-1">Active Users (24h)</p>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats?.activeUsers || 0}</p>
              </div>
              <div className="p-4 rounded-xl surface-muted">
                <p className="text-sm text-secondary-500 dark:text-secondary-400 mb-1">New Signups (7d)</p>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats?.newSignups || 0}</p>
              </div>
              <div className="p-4 rounded-xl surface-muted">
                <p className="text-sm text-secondary-500 dark:text-secondary-400 mb-1">Content Created (7d)</p>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats?.contentCreated || 0}</p>
              </div>
            </div>

            {stats?.analytics && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-secondary-200 dark:border-secondary-800">
                <div>
                  <h3 className="text-sm font-semibold text-secondary-900 dark:text-white mb-3">Projects by Category</h3>
                  {(stats.analytics.projectsByCategory || []).length === 0 ? (
                    <p className="text-xs text-secondary-400">No projects data yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {stats.analytics.projectsByCategory.map((item) => {
                        const pct = Math.min(100, Math.round((item.count / Math.max(stats.totalProjects || 1, 1)) * 100));
                        return (
                          <div key={item.category} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-secondary-700 dark:text-secondary-300 font-medium">{item.category}</span>
                              <span className="text-secondary-500 dark:text-secondary-400">{item.count} ({pct}%)</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-secondary-100 dark:bg-secondary-800 overflow-hidden">
                              <div className="h-full bg-primary-600 dark:bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-secondary-900 dark:text-white mb-3">Reports Status</h3>
                  {(stats.analytics.reportsByStatus || []).length === 0 ? (
                    <p className="text-xs text-secondary-400">No reports recorded.</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {stats.analytics.reportsByStatus.map((r) => (
                        <div key={r.status} className="p-3 rounded-xl surface-muted min-w-[110px]">
                          <p className="text-xs uppercase text-secondary-500 dark:text-secondary-400">{r.status}</p>
                          <p className="text-xl font-bold text-secondary-900 dark:text-white mt-0.5">{r.count}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="card p-6 overflow-x-auto">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">User Management</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-secondary-200 dark:border-secondary-800 text-secondary-500 dark:text-secondary-400">
                <th className="py-3 px-2">Username</th>
                <th className="py-3 px-2">Email</th>
                <th className="py-3 px-2">Status</th>
                <th className="py-3 px-2">Joined</th>
                <th className="py-3 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100 dark:divide-secondary-800">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-2 font-medium text-secondary-900 dark:text-white">@{u.username}</td>
                  <td className="py-3 px-2 text-secondary-600 dark:text-secondary-300">{u.email}</td>
                  <td className="py-3 px-2">
                    <span className={`badge ${u.isSuspended ? 'badge-danger' : 'badge-success'}`}>
                      {u.isSuspended ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-secondary-500 dark:text-secondary-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-2 text-right space-x-2">
                    <button
                      onClick={() => handleToggleSuspend(u)}
                      className={`btn text-xs py-1 px-3 inline-flex items-center gap-1 ${
                        u.isSuspended ? 'btn-primary' : 'btn-secondary text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {u.isSuspended ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      {u.isSuspended ? 'Activate' : 'Suspend'}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u._id)}
                      className="btn btn-secondary text-xs py-1 px-2 text-red-600 dark:text-red-400"
                      title="Delete user"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Reports Queue</h2>
          {reports.length === 0 ? (
            <p className="text-secondary-500 dark:text-secondary-400 py-8 text-center">No reports submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r._id} className="p-4 rounded-xl surface-muted flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`badge ${
                          r.status === 'resolved'
                            ? 'badge-success'
                            : r.status === 'dismissed'
                            ? 'badge-primary'
                            : 'badge-warning'
                        }`}
                      >
                        {r.status}
                      </span>
                      <span className="font-semibold text-secondary-900 dark:text-white">{r.reason}</span>
                    </div>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
                      Reported by @{r.reporter?.username}{' '}
                      {r.reportedUser && `• User: @${r.reportedUser.username}`}
                      {r.reportedPost && `• Post: "${r.reportedPost.content?.slice(0, 40)}"`}
                      {r.reportedProject && `• Project: ${r.reportedProject.title}`}
                    </p>
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReportAction(r._id, 'resolve')}
                        className="btn btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                      <button
                        onClick={() => handleReportAction(r._id, 'dismiss')}
                        className="btn btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Posts ({posts.length})</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {posts.map((p) => (
                <div key={p._id} className="p-3 rounded-xl surface-muted flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">@{p.author?.username}</p>
                    <p className="text-sm text-secondary-800 dark:text-secondary-200 line-clamp-2 mt-0.5">{p.content}</p>
                  </div>
                  <button
                    onClick={() => handleDeletePost(p._id)}
                    className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                    title="Delete post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Projects ({projects.length})</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {projects.map((pr) => (
                <div key={pr._id} className="p-3 rounded-xl surface-muted flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-secondary-900 dark:text-white text-sm">{pr.title}</p>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400">by @{pr.owner?.username}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteProject(pr._id)}
                    className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                    title="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
