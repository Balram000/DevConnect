import { useState, useEffect, useCallback } from 'react';
import { Briefcase, ExternalLink, Github, Trash2, RotateCcw, EyeOff } from 'lucide-react';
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

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'Web Development', label: 'Web Development' },
  { value: 'Mobile App', label: 'Mobile App' },
  { value: 'AI/ML', label: 'AI/ML' },
  { value: 'Data Science', label: 'Data Science' },
  { value: 'DevOps', label: 'DevOps' },
  { value: 'Security', label: 'Security' },
  { value: 'Other', label: 'Other' },
];

const AdminProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [confirmAction, setConfirmAction] = useState(null);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getProjects({
        page,
        limit: 12,
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
      });
      const data = res.data.data;
      setProjects(data.projects || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch projects'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const executeAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, project } = confirmAction;
      if (type === 'remove') {
        await adminApi.removeProject(project._id, reason);
        toast.success('Project hidden from directory');
      } else if (type === 'restore') {
        await adminApi.restoreProject(project._id);
        toast.success('Project restored');
      } else if (type === 'delete') {
        await adminApi.deleteProject(project._id);
        toast.success('Project deleted');
      }
      setConfirmAction(null);
      setReason('');
      fetchProjects();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Project',
      render: (pr) => (
        <div className="max-w-sm">
          <p className="font-semibold text-secondary-900 dark:text-white">{pr.title}</p>
          <p className="text-xs text-secondary-500 dark:text-secondary-400 line-clamp-1 mt-0.5">
            {pr.description}
          </p>
        </div>
      ),
    },
    {
      key: 'owner',
      label: 'Owner',
      render: (pr) => (
        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          @{pr.owner?.username || 'unknown'}
        </span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (pr) => <span className="text-xs text-secondary-600 dark:text-secondary-300">{pr.category}</span>,
    },
    {
      key: 'links',
      label: 'Links',
      render: (pr) => (
        <div className="flex items-center gap-2">
          {pr.githubUrl && (
            <a
              href={pr.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg hover:bg-secondary-100 dark:hover:bg-white/[0.08] text-secondary-600 dark:text-secondary-300"
              title="GitHub Repository"
            >
              <Github className="w-4 h-4" />
            </a>
          )}
          {pr.liveDemoUrl && (
            <a
              href={pr.liveDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg hover:bg-secondary-100 dark:hover:bg-white/[0.08] text-secondary-600 dark:text-secondary-300"
              title="Live Demo"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          {!pr.githubUrl && !pr.liveDemoUrl && <span className="text-xs text-secondary-400">—</span>}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Moderation',
      render: (pr) => <StatusBadge status={pr.isRemoved ? 'removed' : pr.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (pr) => (
        <div className="inline-flex items-center gap-1.5">
          {pr.isRemoved ? (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'restore', project: pr })}
              className="btn btn-primary text-xs py-1 px-2.5"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'remove', project: pr })}
              className="btn btn-secondary text-xs py-1 px-2.5 text-amber-600 dark:text-amber-400"
            >
              <EyeOff className="w-3.5 h-3.5 mr-1" /> Hide
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmAction({ type: 'delete', project: pr })}
            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            title="Delete project"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load projects" description={error} onRetry={fetchProjects} />;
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
          placeholder="Search project title, tech, or description..."
          className="w-full sm:w-80"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={(v) => {
              setCategoryFilter(v);
              setPage(1);
            }}
            options={CATEGORIES}
          />
          <FilterDropdown
            label="Visibility"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Projects' },
              { value: 'active', label: 'Visible' },
              { value: 'removed', label: 'Hidden / Removed' },
            ]}
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={projects}
          loading={loading}
          emptyIcon={Briefcase}
          emptyTitle="No projects match these filters"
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
            ? `Restore "${confirmAction?.project?.title}"?`
            : confirmAction?.type === 'remove'
            ? `Hide "${confirmAction?.project?.title}"?`
            : `Delete "${confirmAction?.project?.title}"?`
        }
        description={
          confirmAction?.type === 'restore'
            ? 'The project will reappear in public listings.'
            : confirmAction?.type === 'remove'
            ? 'The project will be hidden from users until restored.'
            : 'This permanently removes the project and its collaboration requests.'
        }
        confirmLabel={
          confirmAction?.type === 'restore' ? 'Restore Project' : confirmAction?.type === 'remove' ? 'Hide Project' : 'Delete Permanently'
        }
      >
        {confirmAction?.type === 'remove' && (
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional moderation note..."
            className="input text-sm"
          />
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminProjects;
