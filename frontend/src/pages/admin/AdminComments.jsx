import { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Trash2, RotateCcw, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import useDebounce from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/api';
import { ErrorState } from '../../components/ui';
import {
  DataTable,
  SearchBar,
  FilterDropdown,
  StatusBadge,
  Pagination,
  ConfirmDialog,
} from '../../components/admin';

const AdminComments = () => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [confirmAction, setConfirmAction] = useState(null);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getComments({
        page,
        limit: 15,
        search: debouncedSearch,
        status: statusFilter,
      });
      const data = res.data.data;
      setComments(data.comments || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load comments'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const executeAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, comment } = confirmAction;
      if (type === 'remove') {
        await adminApi.removeComment(comment._id, reason);
        toast.success('Comment hidden');
      } else if (type === 'restore') {
        await adminApi.restoreComment(comment._id);
        toast.success('Comment restored');
      } else if (type === 'delete') {
        await adminApi.deleteComment(comment._id);
        toast.success('Comment deleted permanently');
      }
      setConfirmAction(null);
      setReason('');
      fetchComments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'author',
      label: 'Author',
      render: (c) => (
        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          @{c.author?.username || 'unknown'}
        </span>
      ),
    },
    {
      key: 'content',
      label: 'Comment',
      render: (c) => (
        <p className="text-xs text-secondary-800 dark:text-secondary-200 max-w-md line-clamp-2">{c.content}</p>
      ),
    },
    {
      key: 'context',
      label: 'Context',
      render: (c) => (
        <span className="text-xs text-secondary-500 dark:text-secondary-400 line-clamp-1 max-w-xs">
          {c.post ? `Post: "${c.post.content?.slice(0, 40)}..."` : c.video ? `Video: "${c.video.caption?.slice(0, 40)}"` : 'Reply'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (c) => <StatusBadge status={c.isRemoved ? 'removed' : 'active'} />,
    },
    {
      key: 'createdAt',
      label: 'Posted',
      render: (c) => <span className="text-xs text-secondary-500">{new Date(c.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center gap-1.5">
          {c.isRemoved ? (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'restore', comment: c })}
              className="btn btn-primary text-xs py-1 px-2.5"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'remove', comment: c })}
              className="btn btn-secondary text-xs py-1 px-2.5 text-amber-600 dark:text-amber-400"
            >
              <EyeOff className="w-3.5 h-3.5 mr-1" /> Hide
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmAction({ type: 'delete', comment: c })}
            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            title="Delete comment"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load comments" description={error} onRetry={fetchComments} />;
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
          placeholder="Search comment text..."
          className="w-full sm:w-80"
        />
        <FilterDropdown
          label="Status"
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Comments' },
            { value: 'active', label: 'Visible' },
            { value: 'removed', label: 'Hidden / Removed' },
          ]}
        />
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={comments}
          loading={loading}
          emptyIcon={MessageSquare}
          emptyTitle="No comments match your filter"
        />
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => {
          setConfirmAction(null);
          setReason('');
        }}
        onConfirm={executeAction}
        loading={actionLoading}
        variant={confirmAction?.type === 'restore' ? 'primary' : 'danger'}
        title={
          confirmAction?.type === 'restore'
            ? 'Restore Comment?'
            : confirmAction?.type === 'remove'
            ? 'Hide Comment?'
            : 'Delete Comment Permanently?'
        }
        description={
          confirmAction?.type === 'restore'
            ? 'The comment will become visible again under its post or video.'
            : confirmAction?.type === 'remove'
            ? 'The comment will be hidden from public discussions and can be restored.'
            : 'This permanently deletes the comment and any nested replies.'
        }
        confirmLabel={
          confirmAction?.type === 'restore' ? 'Restore Comment' : confirmAction?.type === 'remove' ? 'Hide Comment' : 'Delete Permanently'
        }
      >
        {confirmAction?.type === 'remove' && (
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional moderation reason..."
            className="input text-sm"
          />
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminComments;
