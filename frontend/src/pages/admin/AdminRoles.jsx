import { useState, useEffect, useCallback } from 'react';
import { KeyRound, ShieldCheck, UserPlus, ArrowDownCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '../../services/adminApi';
import useDebounce from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/api';
import { ErrorState, Skeleton } from '../../components/ui';
import { ConfirmDialog, SearchBar, StatusBadge } from '../../components/admin';

const AdminRoles = () => {
  const [rolesData, setRolesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userQuery, setUserQuery] = useState('');
  const debouncedQuery = useDebounce(userQuery, 300);
  const [searchResults, setSearchResults] = useState([]);
  const [pendingChange, setPendingChange] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getRolesOverview();
      setRolesData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load roles overview'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setSearchResults([]);
      return;
    }
    let active = true;
    adminApi
      .getUsers({ search: debouncedQuery, role: 'user', limit: 6 })
      .then((res) => {
        if (active) setSearchResults(res.data.data.users || []);
      })
      .catch(() => {
        if (active) setSearchResults([]);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const confirmRoleUpdate = async () => {
    if (!pendingChange) return;
    setSaving(true);
    try {
      await adminApi.updateUserRole(pendingChange.user._id, pendingChange.nextRole);
      toast.success(`Updated @${pendingChange.user.username} role to ${pendingChange.nextRole}`);
      setPendingChange(null);
      setUserQuery('');
      setSearchResults([]);
      fetchRoles();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Role change rejected'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Unable to load roles" description={error} onRetry={fetchRoles} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Safeguard Banner */}
      <div className="card p-4 border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/20 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <div className="text-xs text-secondary-700 dark:text-secondary-300">
          <span className="font-semibold text-secondary-900 dark:text-white">Privilege Escalation Protection Active:</span>{' '}
          Public registration always assigns <code className="font-mono">role: user</code>, every admin route requires JWT + admin middleware, role changes are audit logged, and the last active administrator cannot be demoted.
        </div>
      </div>

      {/* Role Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(rolesData?.permissionMatrix || []).map((item) => (
          <div key={item.role} className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-semibold text-secondary-900 dark:text-white">{item.label}</h2>
              </div>
              <StatusBadge status={item.role} label={`${item.count} accounts`} />
            </div>
            <ul className="space-y-2 text-xs text-secondary-600 dark:text-secondary-300 list-disc pl-5">
              {item.permissions.map((perm, idx) => (
                <li key={idx}>{perm}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Active Admin Roster & Promote Search */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-secondary-900 dark:text-white">
            Administrators ({rolesData?.admins?.length || 0})
          </h3>
          <div className="space-y-2.5">
            {(rolesData?.admins || []).map((adm) => (
              <div key={adm._id} className="p-3 rounded-xl surface-muted flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white truncate">@{adm.username}</p>
                  <p className="text-xs text-secondary-500 truncate">{adm.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={adm.isSuspended ? 'suspended' : 'active'} />
                  <button
                    type="button"
                    disabled={rolesData.activeAdminCount <= 1 && !adm.isSuspended}
                    onClick={() => setPendingChange({ user: adm, nextRole: 'user' })}
                    title={
                      rolesData.activeAdminCount <= 1
                        ? 'Last active administrator is protected'
                        : 'Demote to user'
                    }
                    className="btn btn-secondary text-xs py-1 px-2.5 disabled:opacity-40"
                  >
                    <ArrowDownCircle className="w-3.5 h-3.5 mr-1" /> Demote
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-secondary-900 dark:text-white">Grant Administrator Role</h3>
            <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-0.5">
              Search an existing developer account to promote to admin.
            </p>
          </div>
          <SearchBar
            value={userQuery}
            onChange={setUserQuery}
            placeholder="Search standard user by username or email..."
          />
          {searchResults.length > 0 && (
            <div className="space-y-2">
              {searchResults.map((u) => (
                <div key={u._id} className="p-3 rounded-xl surface-muted flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-secondary-900 dark:text-white truncate">@{u.username}</p>
                    <p className="text-[11px] text-secondary-500 truncate">{u.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingChange({ user: u, nextRole: 'admin' })}
                    className="btn btn-primary text-xs py-1 px-2.5"
                  >
                    <UserPlus className="w-3.5 h-3.5 mr-1" /> Promote
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingChange)}
        onClose={() => setPendingChange(null)}
        onConfirm={confirmRoleUpdate}
        loading={saving}
        variant={pendingChange?.nextRole === 'admin' ? 'primary' : 'danger'}
        title={`Change @${pendingChange?.user?.username}'s role to ${pendingChange?.nextRole}?`}
        description="Privileged role transitions are immediately enforced on API requests and recorded in Activity Logs."
        confirmLabel={`Set Role: ${pendingChange?.nextRole}`}
      />
    </div>
  );
};

export default AdminRoles;
