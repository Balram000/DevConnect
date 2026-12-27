import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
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
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers || 0, icon: Users, color: 'from-primary-500 to-primary-600' },
    { label: 'Total Posts', value: stats?.totalPosts || 0, icon: FileText, color: 'from-emerald-500 to-emerald-600' },
    { label: 'Total Projects', value: stats?.totalProjects || 0, icon: Briefcase, color: 'from-accent-500 to-accent-600' },
    { label: 'Pending Reports', value: stats?.totalReports || 0, icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
  ];

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-glow">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-secondary-900">Admin Dashboard</h1>
            <p className="text-secondary-500 mt-1">Manage users, reports, and platform content</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 bg-white p-1 rounded-xl border border-secondary-200">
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
                activeTab === tab.id ? 'bg-primary-600 text-white' : 'text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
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

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <div className="card p-6">
              <h2 className="text-xl font-semibold text-secondary-900 mb-6">Quick Actions</h2>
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
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-accent-100 rounded-xl">
                  <Activity className="w-5 h-5 text-accent-600" />
                </div>
                <h2 className="text-xl font-semibold text-secondary-900">Recent Platform Activity</h2>
              </div>
              {activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Clock className="w-8 h-8 text-secondary-400 mb-2" />
                  <p className="text-secondary-500">No recent activity recorded.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {activity.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-secondary-50 flex justify-between items-center gap-3">
                      <p className="text-sm text-secondary-700">
                        <span className="font-semibold text-secondary-900">@{item.user}</span> {item.action}
                      </p>
                      <span className="text-xs text-secondary-400 whitespace-nowrap">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-emerald-100 rounded-xl">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="text-xl font-semibold text-secondary-900">Platform Overview</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-secondary-50 border border-secondary-100">
                <p className="text-sm text-secondary-500 mb-1">Active Users (24h)</p>
                <p className="text-2xl font-bold text-secondary-900">{stats?.activeUsers || 0}</p>
              </div>
              <div className="p-4 rounded-xl bg-secondary-50 border border-secondary-100">
                <p className="text-sm text-secondary-500 mb-1">New Signups (7d)</p>
                <p className="text-2xl font-bold text-secondary-900">{stats?.newSignups || 0}</p>
              </div>
              <div className="p-4 rounded-xl bg-secondary-50 border border-secondary-100">
                <p className="text-sm text-secondary-500 mb-1">Content Created (7d)</p>
                <p className="text-2xl font-bold text-secondary-900">{stats?.contentCreated || 0}</p>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="card p-6 overflow-x-auto">
          <h2 className="text-xl font-semibold text-secondary-900 mb-4">User Management</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-secondary-200 text-secondary-500">
                <th className="py-3 px-2">Username</th>
                <th className="py-3 px-2">Email</th>
                <th className="py-3 px-2">Status</th>
                <th className="py-3 px-2">Joined</th>
                <th className="py-3 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-2 font-medium text-secondary-900">@{u.username}</td>
                  <td className="py-3 px-2 text-secondary-600">{u.email}</td>
                  <td className="py-3 px-2">
                    <span className={`badge ${u.isSuspended ? 'badge-danger' : 'badge-success'}`}>
                      {u.isSuspended ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-secondary-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-2 text-right space-x-2">
                    <button
                      onClick={() => handleToggleSuspend(u)}
                      className={`btn text-xs py-1 px-3 inline-flex items-center gap-1 ${
                        u.isSuspended ? 'btn-primary' : 'btn-secondary text-amber-600'
                      }`}
                    >
                      {u.isSuspended ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      {u.isSuspended ? 'Activate' : 'Suspend'}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u._id)}
                      className="btn btn-secondary text-xs py-1 px-2 text-red-600"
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
          <h2 className="text-xl font-semibold text-secondary-900">Reports Queue</h2>
          {reports.length === 0 ? (
            <p className="text-secondary-500 py-8 text-center">No reports submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r._id} className="p-4 rounded-xl bg-secondary-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                      <span className="font-semibold text-secondary-900">{r.reason}</span>
                    </div>
                    <p className="text-xs text-secondary-500 mt-1">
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
            <h2 className="text-xl font-semibold text-secondary-900">Posts ({posts.length})</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {posts.map((p) => (
                <div key={p._id} className="p-3 rounded-xl bg-secondary-50 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary-600">@{p.author?.username}</p>
                    <p className="text-sm text-secondary-800 line-clamp-2 mt-0.5">{p.content}</p>
                  </div>
                  <button
                    onClick={() => handleDeletePost(p._id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h2 className="text-xl font-semibold text-secondary-900">Projects ({projects.length})</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {projects.map((pr) => (
                <div key={pr._id} className="p-3 rounded-xl bg-secondary-50 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-secondary-900 text-sm">{pr.title}</p>
                    <p className="text-xs text-secondary-500">by @{pr.owner?.username}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteProject(pr._id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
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
