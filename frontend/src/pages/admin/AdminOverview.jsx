import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  FileText,
  Briefcase,
  ShieldAlert,
  Activity,
  Clock,
  ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import { getErrorMessage } from '../../utils/api';
import { ErrorState, EmptyState, Skeleton } from '../../components/ui';
import { StatCard, AnalyticsChart } from '../../components/admin';

const AdminOverview = () => {
  const [range, setRange] = useState('7d');
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, actRes] = await Promise.all([
        adminApi.getStats(range),
        adminApi.getActivity(12),
      ]);
      setStats(statsRes.data.data);
      setActivity(actRes.data.data || []);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load overview metrics');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Unable to load Admin Overview" description={error} onRetry={fetchOverview} />;
  }

  const growth = stats?.growth || {};
  const analytics = stats?.analytics || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary-500 dark:text-secondary-400">
          Live platform overview across users, community content, and moderation queues.
        </p>
        <div className="inline-flex rounded-xl border border-secondary-200 dark:border-white/[0.08] bg-white dark:bg-[#0d111b] p-1">
          {[
            { id: '7d', label: 'Last 7 days' },
            { id: '30d', label: 'Last 30 days' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                range === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard
          label="Total Registered Users"
          value={stats?.totalUsers ?? 0}
          icon={Users}
          color="indigo"
          growthPct={growth.usersPct}
          hint={`${stats?.newSignups ?? 0} joined in ${range}`}
        />
        <StatCard
          label="Active Users (24h)"
          value={stats?.activeUsers ?? 0}
          icon={UserCheck}
          color="emerald"
          hint="Online or recently active"
        />
        <StatCard
          label="Suspended Users"
          value={stats?.suspendedUsers ?? 0}
          icon={UserX}
          color="rose"
          hint="Restricted accounts"
        />
        <StatCard
          label="Total Posts"
          value={stats?.totalPosts ?? 0}
          icon={FileText}
          color="blue"
          growthPct={growth.postsPct}
          hint="Active community posts"
        />
        <StatCard
          label="Total Projects"
          value={stats?.totalProjects ?? 0}
          icon={Briefcase}
          color="indigo"
          growthPct={growth.projectsPct}
          hint="Active developer projects"
        />
        <StatCard
          label="Pending Reports"
          value={stats?.totalReports ?? 0}
          icon={ShieldAlert}
          color="amber"
          hint={`${stats?.underReviewReports ?? 0} currently under review`}
        />
      </div>

      {/* Recharts Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsChart
          title="Registration & Content Trends"
          subtitle={`Daily signups, posts, and projects (${range})`}
          type="area"
          data={analytics.engagementTrends || []}
          nameKey="date"
          series={[
            { key: 'signups', label: 'Signups', color: '#4f46e5' },
            { key: 'posts', label: 'Posts', color: '#10b981' },
            { key: 'projects', label: 'Projects', color: '#2563eb' },
          ]}
        />
        <AnalyticsChart
          title="Projects by Category"
          subtitle="Distribution across technical categories"
          type="bar"
          data={analytics.projectsByCategory || []}
          nameKey="category"
          valueKey="count"
        />
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 space-y-3">
          <h2 className="text-base font-semibold text-secondary-900 dark:text-white mb-2">Quick Actions</h2>
          {[
            { to: '/admin/users', label: 'View Users', icon: Users, desc: 'Search, inspect, suspend, or manage roles' },
            { to: '/admin/reports', label: `Review Reports (${stats?.totalReports ?? 0})`, icon: ShieldAlert, desc: 'Triage flagged users and content' },
            { to: '/admin/posts', label: 'Manage Posts', icon: FileText, desc: 'Moderate or restore community posts' },
            { to: '/admin/projects', label: 'View Projects', icon: Briefcase, desc: 'Inspect developer project listings' },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex items-center justify-between gap-3 p-3 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-white/[0.06] transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-secondary-900 dark:text-white">{act.label}</p>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate">{act.desc}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-secondary-400 group-hover:text-indigo-500 shrink-0" />
              </Link>
            );
          })}
        </div>

        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60">
                <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h2 className="text-base font-semibold text-secondary-900 dark:text-white">Recent Activity</h2>
            </div>
            <Link to="/admin/audit-logs" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Full Audit Log
            </Link>
          </div>

          {activity.length === 0 ? (
            <EmptyState icon={Clock} title="No recent activity recorded" description="Platform events will appear here." />
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {activity.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl surface-muted flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-secondary-700 dark:text-secondary-300">
                      <span className="font-semibold text-secondary-900 dark:text-white">@{item.user}</span>{' '}
                      {item.action}
                    </p>
                  </div>
                  <span className="text-xs text-secondary-400 dark:text-secondary-500 whitespace-nowrap">
                    {new Date(item.date).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;
