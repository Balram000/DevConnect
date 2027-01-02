import { useState, useEffect, useCallback } from 'react';
import adminApi from '../../services/adminApi';
import { getErrorMessage } from '../../utils/api';
import { ErrorState, Skeleton } from '../../components/ui';
import { AnalyticsChart } from '../../components/admin';

const AdminAnalytics = () => {
  const [range, setRange] = useState('30d');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getStats(range);
      setStats(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics'));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-72 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Analytics unavailable" description={error} onRetry={fetchAnalytics} />;
  }

  const analytics = stats?.analytics || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary-500 dark:text-secondary-400">
          Historical platform trends computed directly from MongoDB collections.
        </p>
        <div className="inline-flex rounded-xl border border-secondary-200 dark:border-white/[0.08] bg-white dark:bg-[#0d111b] p-1">
          {[
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                range === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-secondary-600 dark:text-secondary-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsChart
          title="User Registration Trends"
          subtitle={`Daily developer signups (${range})`}
          type="area"
          data={analytics.dailySignups || []}
          nameKey="date"
          series={[{ key: 'count', label: 'New Users', color: '#4f46e5' }]}
        />

        <AnalyticsChart
          title="User Engagement Trends"
          subtitle={`Daily posts, comments, and projects (${range})`}
          type="area"
          data={analytics.engagementTrends || []}
          nameKey="date"
          series={[
            { key: 'posts', label: 'Posts', color: '#2563eb' },
            { key: 'comments', label: 'Comments', color: '#10b981' },
            { key: 'projects', label: 'Projects', color: '#8b5cf6' },
          ]}
        />

        <AnalyticsChart
          title="Projects by Category"
          subtitle="Category breakdown across active projects"
          type="bar"
          data={analytics.projectsByCategory || []}
          nameKey="category"
          valueKey="count"
        />

        <AnalyticsChart
          title="Reports by Status"
          subtitle="Current distribution across moderation queue"
          type="pie"
          data={analytics.reportsByStatus || []}
          nameKey="status"
          valueKey="count"
          emptyMessage="No reports recorded yet."
        />
      </div>
    </div>
  );
};

export default AdminAnalytics;
