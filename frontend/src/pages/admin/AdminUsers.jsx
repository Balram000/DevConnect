import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Users, Eye, Ban, CheckCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import useDebounce from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/api';
import { Avatar, ErrorState } from '../../components/ui';
import {
  DataTable,
  SearchBar,
  FilterDropdown,
  StatusBadge,
  Pagination,
  ConfirmDialog,
  UserDetailsDrawer,
} from '../../components/admin';

const AdminUsers = () => {
  const outlet = useOutletContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getUsers({
        page,
        limit: 12,
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
        sort: sortBy,
      });
      const data = res.data.data;
      setUsers(data.users || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch users'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter, sortBy]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, user } = confirmAction;
      if (type === 'suspend') {
        await adminApi.suspendUser(user._id, suspendReason);
        toast.success(`Suspended @${user.username}`);
      } else if (type === 'activate') {
        await adminApi.activateUser(user._id);
        toast.success(`Activated @${user.username}`);
      } else if (type === 'delete') {
        await adminApi.deleteUser(user._id);
        toast.success(`Deleted @${user.username}`);
        if (selectedUserId === user._id) setSelectedUserId(null);
      }
      setConfirmAction(null);
      setSuspendReason('');
      fetchUsers();
      outlet?.refreshPendingReports?.();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Developer',
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar src={u.profile?.avatar} name={u.profile?.fullName || u.username} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-secondary-900 dark:text-white truncate">
              {u.profile?.fullName || u.username}
            </p>
            <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate">@{u.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (u) => <span className="text-secondary-600 dark:text-secondary-300 text-xs">{u.email}</span>,
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => <StatusBadge status={u.role} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (u) => <StatusBadge status={u.isSuspended ? 'suspended' : 'active'} />,
    },
    {
      key: 'joined',
      label: 'Joined Date',
      render: (u) => (
        <span className="text-xs text-secondary-500 dark:text-secondary-400">
          {new Date(u.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedUserId(u._id)}
            className="btn btn-secondary text-xs py-1 px-2.5"
            title="View user details"
          >
            <Eye className="w-3.5 h-3.5 mr-1" /> Details
          </button>
          {u.role !== 'admin' && (
            <>
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    type: u.isSuspended ? 'activate' : 'suspend',
                    user: u,
                  })
                }
                className={`btn text-xs py-1 px-2.5 ${
                  u.isSuspended ? 'btn-primary' : 'btn-secondary text-amber-600 dark:text-amber-400'
                }`}
              >
                {u.isSuspended ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 mr-1" /> Activate
                  </>
                ) : (
                  <>
                    <Ban className="w-3.5 h-3.5 mr-1" /> Suspend
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'delete', user: u })}
                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                title="Delete user"
                aria-label="Delete user"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (error) {
    return <ErrorState title="Failed to load users" description={error} onRetry={fetchUsers} />;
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
          placeholder="Search name, @username, or email..."
          className="w-full sm:w-72"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Role"
            value={roleFilter}
            onChange={(v) => {
              setRoleFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Roles' },
              { value: 'user', label: 'User' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'suspended', label: 'Suspended' },
            ]}
          />
          <FilterDropdown
            label="Sort"
            value={sortBy}
            onChange={(v) => {
              setSortBy(v);
              setPage(1);
            }}
            options={[
              { value: 'newest', label: 'Newest First' },
              { value: 'oldest', label: 'Oldest First' },
              { value: 'username', label: 'Username A-Z' },
            ]}
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          emptyIcon={Users}
          emptyTitle="No matching users"
          emptyDescription="Try clearing your filters or searching with another keyword."
        />
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </div>

      <UserDetailsDrawer
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
        onSuspendToggle={(user) =>
          setConfirmAction({ type: user.isSuspended ? 'activate' : 'suspend', user })
        }
        onDeleteUser={(user) => setConfirmAction({ type: 'delete', user })}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => {
          setConfirmAction(null);
          setSuspendReason('');
        }}
        onConfirm={executeConfirmedAction}
        loading={actionLoading}
        variant={confirmAction?.type === 'activate' ? 'primary' : 'danger'}
        title={
          confirmAction?.type === 'suspend'
            ? `Suspend @${confirmAction?.user?.username}?`
            : confirmAction?.type === 'activate'
            ? `Activate @${confirmAction?.user?.username}?`
            : `Permanently Delete @${confirmAction?.user?.username}?`
        }
        description={
          confirmAction?.type === 'suspend'
            ? 'Suspended users are immediately signed out and cannot sign in until reactivated.'
            : confirmAction?.type === 'activate'
            ? 'This restores full platform access for this developer account.'
            : 'This permanently deletes the user account along with their profile, posts, comments, and owned projects.'
        }
        confirmLabel={
          confirmAction?.type === 'suspend'
            ? 'Suspend Account'
            : confirmAction?.type === 'activate'
            ? 'Activate Account'
            : 'Delete Permanently'
        }
      >
        {confirmAction?.type === 'suspend' && (
          <input
            type="text"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Optional suspension reason..."
            className="input text-sm"
          />
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminUsers;
