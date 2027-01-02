import { useState, useEffect, useCallback } from 'react';
import { History } from 'lucide-react';
import adminApi from '../../services/adminApi';
import useDebounce from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/api';
import { ErrorState } from '../../components/ui';
import { DataTable, SearchBar, FilterDropdown, StatusBadge, Pagination } from '../../components/admin';

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'admin_login', label: 'Admin Login' },
  { value: 'user_suspend', label: 'User Suspend' },
  { value: 'user_activate', label: 'User Activate' },
  { value: 'user_delete', label: 'User Delete' },
  { value: 'user_role_change', label: 'Role Change' },
  { value: 'post_remove', label: 'Post Remove' },
  { value: 'post_restore', label: 'Post Restore' },
  { value: 'post_delete', label: 'Post Delete' },
  { value: 'project_remove', label: 'Project Remove' },
  { value: 'project_restore', label: 'Project Restore' },
  { value: 'project_delete', label: 'Project Delete' },
  { value: 'comment_remove', label: 'Comment Remove' },
  { value: 'comment_restore', label: 'Comment Restore' },
  { value: 'report_review', label: 'Report Review' },
  { value: 'report_resolve', label: 'Report Resolve' },
  { value: 'report_dismiss', label: 'Report Dismiss' },
  { value: 'settings_update', label: 'Settings Update' },
];

const TARGET_OPTIONS = [
  { value: 'all', label: 'All Targets' },
  { value: 'auth', label: 'Auth' },
  { value: 'user', label: 'User' },
  { value: 'post', label: 'Post' },
  { value: 'project', label: 'Project' },
  { value: 'comment', label: 'Comment' },
  { value: 'report', label: 'Report' },
  { value: 'settings', label: 'Settings' },
];

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [actionFilter, setActionFilter] = useState('all');
  const [targetFilter, setTargetFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getAuditLogs({
        page,
        limit: 20,
        search: debouncedSearch,
        action: actionFilter,
        targetType: targetFilter,
      });
      const data = res.data.data;
      setLogs(data.logs || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load audit logs'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, actionFilter, targetFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns = [
    {
      key: 'action',
      label: 'Action',
      render: (l) => (
        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-secondary-100 dark:bg-white/[0.06] text-secondary-800 dark:text-secondary-200">
          {l.action}
        </span>
      ),
    },
    {
      key: 'summary',
      label: 'Summary',
      render: (l) => <span className="text-xs text-secondary-800 dark:text-secondary-200">{l.summary}</span>,
    },
    {
      key: 'targetType',
      label: 'Resource',
      render: (l) => <StatusBadge status={l.targetType} />,
    },
    {
      key: 'admin',
      label: 'Administrator',
      render: (l) => (
        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          @{l.admin?.username || 'system'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      align: 'right',
      render: (l) => (
        <span className="text-xs text-secondary-500 whitespace-nowrap">
          {new Date(l.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load activity logs" description={error} onRetry={fetchLogs} />;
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
          placeholder="Search audit log summaries..."
          className="w-full sm:w-80"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Action"
            value={actionFilter}
            onChange={(v) => {
              setActionFilter(v);
              setPage(1);
            }}
            options={ACTION_OPTIONS}
          />
          <FilterDropdown
            label="Resource"
            value={targetFilter}
            onChange={(v) => {
              setTargetFilter(v);
              setPage(1);
            }}
            options={TARGET_OPTIONS}
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={logs}
          loading={loading}
          emptyIcon={History}
          emptyTitle="No audit logs found"
          emptyDescription="Privileged administrator actions will be logged automatically here."
        />
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>
    </div>
  );
};

export default AdminAuditLogs;
