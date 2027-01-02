import { useState, useEffect, useCallback } from 'react';
import { Save, Shield, Bell, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import { getErrorMessage } from '../../utils/api';
import { ErrorState, Skeleton } from '../../components/ui';

const AdminSettings = () => {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getSettings();
      setForm(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load platform settings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        platformName: form.platformName,
        platformDescription: form.platformDescription,
        maintenanceMode: Boolean(form.maintenanceMode),
        allowNewRegistrations: Boolean(form.allowNewRegistrations),
        moderation: {
          requireEmailVerification: Boolean(form.moderation?.requireEmailVerification),
          autoReviewReportThreshold: Number(form.moderation?.autoReviewReportThreshold || 3),
          enableAutomatedKeywordFilter: Boolean(form.moderation?.enableAutomatedKeywordFilter),
        },
        notifications: {
          emailAlertsOnReport: Boolean(form.notifications?.emailAlertsOnReport),
          weeklyDigestEnabled: Boolean(form.notifications?.weeklyDigestEnabled),
          systemAnnouncementsEnabled: Boolean(form.notifications?.systemAnnouncementsEnabled),
        },
      };
      const res = await adminApi.updateSettings(payload);
      setForm(res.data.data);
      toast.success('Platform settings saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl">
        <Skeleton className="h-52 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
    );
  }

  if (error || !form) {
    return <ErrorState title="Settings unavailable" description={error} onRetry={fetchSettings} />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl animate-fade-in">
      {/* General Configuration */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-secondary-900 dark:text-white">General Platform Configuration</h2>
        </div>

        <div>
          <label className="block text-xs font-semibold text-secondary-600 dark:text-secondary-300 mb-1.5">
            Platform Name
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={form.platformName || ''}
            onChange={(e) => setForm({ ...form, platformName: e.target.value })}
            className="input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-secondary-600 dark:text-secondary-300 mb-1.5">
            Platform Description
          </label>
          <textarea
            rows={3}
            maxLength={400}
            value={form.platformDescription || ''}
            onChange={(e) => setForm({ ...form, platformDescription: e.target.value })}
            className="input text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-3 rounded-xl surface-muted cursor-pointer">
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">Maintenance Mode</p>
              <p className="text-xs text-secondary-500">Flag system status for scheduled updates</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.maintenanceMode)}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              className="h-4 w-4 text-indigo-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl surface-muted cursor-pointer">
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">Allow New Registrations</p>
              <p className="text-xs text-secondary-500">Controls public /register signups</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.allowNewRegistrations)}
              onChange={(e) => setForm({ ...form, allowNewRegistrations: e.target.checked })}
              className="h-4 w-4 text-indigo-600 rounded"
            />
          </label>
        </div>
      </div>

      {/* Moderation Rules */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-secondary-900 dark:text-white">Content Moderation Rules</h2>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-xl surface-muted cursor-pointer">
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">Require Email Verification</p>
              <p className="text-xs text-secondary-500">Track verification status before elevated community features</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.moderation?.requireEmailVerification)}
              onChange={(e) =>
                setForm({
                  ...form,
                  moderation: { ...form.moderation, requireEmailVerification: e.target.checked },
                })
              }
              className="h-4 w-4 text-indigo-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl surface-muted cursor-pointer">
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">Automated Keyword Filtering</p>
              <p className="text-xs text-secondary-500">Flag suspicious terms during content submissions</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.moderation?.enableAutomatedKeywordFilter)}
              onChange={(e) =>
                setForm({
                  ...form,
                  moderation: { ...form.moderation, enableAutomatedKeywordFilter: e.target.checked },
                })
              }
              className="h-4 w-4 text-indigo-600 rounded"
            />
          </label>

          <div className="p-3 rounded-xl surface-muted flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">Auto-Review Report Threshold</p>
              <p className="text-xs text-secondary-500">Reports needed before surfacing priority escalation (1-50)</p>
            </div>
            <input
              type="number"
              min={1}
              max={50}
              value={form.moderation?.autoReviewReportThreshold ?? 3}
              onChange={(e) =>
                setForm({
                  ...form,
                  moderation: { ...form.moderation, autoReviewReportThreshold: e.target.value },
                })
              }
              className="input w-24 text-sm text-center"
            />
          </div>
        </div>
      </div>

      {/* Notification Configuration */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-secondary-900 dark:text-white">Notification Settings</h2>
        </div>

        <div className="space-y-3">
          {[
            { key: 'emailAlertsOnReport', label: 'Admin Alerts on New Reports', desc: 'Notify moderators when new reports arrive' },
            { key: 'weeklyDigestEnabled', label: 'Weekly Digest Emails', desc: 'Send weekly platform activity summaries' },
            { key: 'systemAnnouncementsEnabled', label: 'System Announcements', desc: 'Allow global platform banner notifications' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between p-3 rounded-xl surface-muted cursor-pointer">
              <div>
                <p className="text-sm font-medium text-secondary-900 dark:text-white">{item.label}</p>
                <p className="text-xs text-secondary-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form.notifications?.[item.key])}
                onChange={(e) =>
                  setForm({
                    ...form,
                    notifications: { ...form.notifications, [item.key]: e.target.checked },
                  })
                }
                className="h-4 w-4 text-indigo-600 rounded"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        {form.updatedBy?.username ? (
          <p className="text-xs text-secondary-400">
            Last updated by @{form.updatedBy.username} on {new Date(form.updatedAt).toLocaleString()}
          </p>
        ) : (
          <span />
        )}
        <button type="submit" disabled={saving} className="btn btn-primary gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
};

export default AdminSettings;
