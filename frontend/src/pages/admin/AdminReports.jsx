import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ShieldAlert, Eye, Check, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import useDebounce from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/api';
import { ErrorState, Modal } from '../../components/ui';
import {
  DataTable,
  SearchBar,
  FilterDropdown,
  StatusBadge,
  Pagination,
} from '../../components/admin';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate_content', label: 'Inappropriate Content' },
  { value: 'fake_account', label: 'Fake Account' },
  { value: 'copyright', label: 'Copyright' },
  { value: 'other', label: 'Other' },
];

const AdminReports = () => {
  const outlet = useOutletContext();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [activeReport, setActiveReport] = useState(null);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getReports({
        page,
        limit: 12,
        search: debouncedSearch,
        status: statusFilter,
        category: categoryFilter,
      });
      const data = res.data.data;
      setReports(data.reports || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load reports'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleTransition = async (reportId, action, moderationNotes = '') => {
    setUpdating(true);
    try {
      let res;
      if (action === 'review') res = await adminApi.reviewReport(reportId, moderationNotes);
      else if (action === 'resolve') res = await adminApi.resolveReport(reportId, moderationNotes);
      else res = await adminApi.dismissReport(reportId, moderationNotes);

      toast.success(res.data?.message || 'Report updated');
      if (activeReport?._id === reportId) {
        setActiveReport(res.data.data);
      }
      fetchReports();
      outlet?.refreshPendingReports?.();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update report'));
    } finally {
      setUpdating(false);
    }
  };

  const renderTargetSummary = (r) => {
    if (r.reportedUser) return `User: @${r.reportedUser.username}`;
    if (r.reportedPost) return `Post: "${r.reportedPost.content?.slice(0, 45)}..."`;
    if (r.reportedProject) return `Project: ${r.reportedProject.title}`;
    return 'Platform Content';
  };

  const columns = [
    {
      key: 'reason',
      label: 'Report',
      render: (r) => (
        <div className="max-w-xs">
          <p className="font-semibold text-secondary-900 dark:text-white text-xs">{r.reason}</p>
          <p className="text-[11px] text-secondary-500 dark:text-secondary-400 truncate mt-0.5">
            {renderTargetSummary(r)}
          </p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (r) => <StatusBadge status={r.category || 'other'} />,
    },
    {
      key: 'reporter',
      label: 'Reporter',
      render: (r) => (
        <span className="text-xs text-secondary-600 dark:text-secondary-300">
          @{r.reporter?.username || 'unknown'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'createdAt',
      label: 'Submitted',
      render: (r) => (
        <span className="text-xs text-secondary-500">{new Date(r.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveReport(r);
              setNotes(r.moderationNotes || '');
            }}
            className="btn btn-secondary text-xs py-1 px-2.5"
          >
            <Eye className="w-3.5 h-3.5 mr-1" /> Review
          </button>
          {(r.status === 'pending' || r.status === 'under_review') && (
            <>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleTransition(r._id, 'resolve', r.moderationNotes || '')}
                className="btn btn-primary text-xs py-1 px-2.5"
                title="Resolve"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleTransition(r._id, 'dismiss', r.moderationNotes || '')}
                className="btn btn-secondary text-xs py-1 px-2.5"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load reports" description={error} onRetry={fetchReports} />;
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search reason, description, or notes..."
          className="w-full sm:w-72"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={(v) => {
              setCategoryFilter(v);
              setPage(1);
            }}
            options={CATEGORY_OPTIONS}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={reports}
          loading={loading}
          emptyIcon={ShieldAlert}
          emptyTitle="No reports in queue"
          emptyDescription="Reports submitted by users will appear here for review."
        />
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>

      {/* Report Detail & Moderation Modal */}
      <Modal
        open={Boolean(activeReport)}
        onClose={() => setActiveReport(null)}
        title="Moderation Report Details"
        icon={ShieldAlert}
        maxWidth="lg"
      >
        {activeReport && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={activeReport.status} />
                <StatusBadge status={activeReport.category || 'other'} />
              </div>
              <span className="text-xs text-secondary-400">
                Submitted {new Date(activeReport.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="p-4 rounded-xl surface-muted space-y-2">
              <p className="font-semibold text-secondary-900 dark:text-white">{activeReport.reason}</p>
              {activeReport.description && (
                <p className="text-xs text-secondary-600 dark:text-secondary-300">{activeReport.description}</p>
              )}
              <div className="pt-2 border-t border-secondary-200 dark:border-white/10 text-xs space-y-1 text-secondary-500">
                <p>
                  <span className="font-medium text-secondary-700 dark:text-secondary-300">Reporter:</span>{' '}
                  @{activeReport.reporter?.username} ({activeReport.reporter?.email})
                </p>
                <p>
                  <span className="font-medium text-secondary-700 dark:text-secondary-300">Reported Target:</span>{' '}
                  {renderTargetSummary(activeReport)}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-secondary-600 dark:text-secondary-300 mb-1.5">
                Moderation Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document findings or action taken..."
                className="input text-sm"
              />
            </div>

            {activeReport.history?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Status History
                </p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {activeReport.history.map((h, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg surface-muted text-xs flex justify-between items-center gap-2">
                      <div>
                        <span className="font-semibold capitalize">{h.status.replace('_', ' ')}</span>
                        {h.actor?.username && <span className="text-secondary-500"> by @{h.actor.username}</span>}
                        {h.note && <p className="text-secondary-500 mt-0.5">{h.note}</p>}
                      </div>
                      <span className="text-[11px] text-secondary-400 whitespace-nowrap">
                        {new Date(h.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-secondary-200 dark:border-white/10">
              <button
                type="button"
                disabled={updating}
                onClick={() => handleTransition(activeReport._id, 'review', notes)}
                className="btn btn-secondary text-xs"
              >
                Mark Under Review
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleTransition(activeReport._id, 'dismiss', notes)}
                className="btn btn-secondary text-xs"
              >
                Dismiss Report
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleTransition(activeReport._id, 'resolve', notes)}
                className="btn btn-primary text-xs"
              >
                Resolve Report
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminReports;
