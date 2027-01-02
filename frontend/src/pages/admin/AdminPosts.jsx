import { useState, useEffect, useCallback } from 'react';
import { FileText, Eye, Trash2, RotateCcw, EyeOff, Heart, MessageCircle } from 'lucide-react';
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
  ConfirmDialog,
} from '../../components/admin';

const AdminPosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [authorFilter, setAuthorFilter] = useState('');
  const debouncedAuthor = useDebounce(authorFilter, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [previewPost, setPreviewPost] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getPosts({
        page,
        limit: 12,
        search: debouncedSearch,
        author: debouncedAuthor,
        status: statusFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      const data = res.data.data;
      setPosts(data.posts || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch posts'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, debouncedAuthor, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const executeAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, post } = confirmAction;
      if (type === 'remove') {
        await adminApi.removePost(post._id, reason);
        toast.success('Post removed from feed');
      } else if (type === 'restore') {
        await adminApi.restorePost(post._id);
        toast.success('Post restored');
      } else if (type === 'delete') {
        await adminApi.deletePost(post._id);
        toast.success('Post permanently deleted');
      }
      setConfirmAction(null);
      setReason('');
      fetchPosts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Moderation action failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'author',
      label: 'Author',
      render: (p) => (
        <div>
          <p className="font-semibold text-secondary-900 dark:text-white text-xs">@{p.author?.username || 'unknown'}</p>
          <p className="text-[11px] text-secondary-400">{p.author?.email || ''}</p>
        </div>
      ),
    },
    {
      key: 'content',
      label: 'Post Content',
      render: (p) => (
        <p className="text-secondary-700 dark:text-secondary-300 line-clamp-2 max-w-md text-xs">
          {p.content}
        </p>
      ),
    },
    {
      key: 'engagement',
      label: 'Engagement',
      render: (p) => (
        <div className="flex items-center gap-3 text-xs text-secondary-500">
          <span className="inline-flex items-center gap-1">
            <Heart className="w-3.5 h-3.5" /> {p.likes?.length || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5" /> {p.comments?.length || 0}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (p) => <StatusBadge status={p.isRemoved ? 'removed' : 'active'} />,
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (p) => (
        <span className="text-xs text-secondary-500">{new Date(p.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewPost(p)}
            className="btn btn-secondary text-xs py-1 px-2.5"
            title="View post"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {p.isRemoved ? (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'restore', post: p })}
              className="btn btn-primary text-xs py-1 px-2.5"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'remove', post: p })}
              className="btn btn-secondary text-xs py-1 px-2.5 text-amber-600 dark:text-amber-400"
            >
              <EyeOff className="w-3.5 h-3.5 mr-1" /> Remove
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmAction({ type: 'delete', post: p })}
            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            title="Permanently delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load posts" description={error} onRetry={fetchPosts} />;
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search post content..."
          className="lg:col-span-2"
        />
        <SearchBar
          value={authorFilter}
          onChange={(v) => {
            setAuthorFilter(v);
            setPage(1);
          }}
          placeholder="Filter by author..."
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Posts' },
            { value: 'active', label: 'Visible' },
            { value: 'removed', label: 'Removed' },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="input py-1.5 text-xs"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="input py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={posts}
          loading={loading}
          emptyIcon={FileText}
          emptyTitle="No posts match these filters"
        />
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>

      <Modal open={Boolean(previewPost)} onClose={() => setPreviewPost(null)} title="Post Details" icon={FileText}>
        {previewPost && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                @{previewPost.author?.username}
              </span>
              <StatusBadge status={previewPost.isRemoved ? 'removed' : 'active'} />
            </div>
            <p className="text-secondary-800 dark:text-secondary-200 whitespace-pre-wrap">{previewPost.content}</p>
            {previewPost.codeSnippet?.code && (
              <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs overflow-x-auto font-mono">
                {previewPost.codeSnippet.code}
              </pre>
            )}
            <div className="flex items-center gap-4 text-xs text-secondary-500 pt-2 border-t border-secondary-200 dark:border-white/10">
              <span>Likes: {previewPost.likes?.length || 0}</span>
              <span>Comments: {previewPost.comments?.length || 0}</span>
              <span>Posted: {new Date(previewPost.createdAt).toLocaleString()}</span>
            </div>
          </div>
        )}
      </Modal>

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
            ? 'Restore Post?'
            : confirmAction?.type === 'remove'
            ? 'Remove Post from Public Feed?'
            : 'Permanently Delete Post?'
        }
        description={
          confirmAction?.type === 'restore'
            ? 'The post will become visible in the public community feed again.'
            : confirmAction?.type === 'remove'
            ? 'The post will be hidden from the public feed and can be restored later.'
            : 'This permanently deletes the post and all its comments.'
        }
        confirmLabel={
          confirmAction?.type === 'restore' ? 'Restore Post' : confirmAction?.type === 'remove' ? 'Remove Post' : 'Delete Permanently'
        }
      >
        {confirmAction?.type === 'remove' && (
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for moderation removal..."
            className="input text-sm"
          />
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminPosts;
