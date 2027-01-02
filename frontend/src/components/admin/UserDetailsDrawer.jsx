import { useEffect, useState } from 'react';
import { X, Mail, MapPin, Calendar, Ban, CheckCircle, Trash2, FileText, Briefcase } from 'lucide-react';
import adminApi from '../../services/adminApi';
import { Avatar, Skeleton } from '../ui';
import StatusBadge from './StatusBadge';

const UserDetailsDrawer = ({ userId, onClose, onSuspendToggle, onDeleteUser }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminApi.getUserDetails(userId);
        if (active) setDetails(res.data.data);
      } catch {
        if (active) setDetails(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [userId]);

  if (!userId) return null;

  const u = details?.user;
  const profile = details?.profile;
  const counts = details?.counts || {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-white dark:bg-[#0d111b] border-l border-secondary-200 dark:border-white/[0.08] h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0d111b]/95 backdrop-blur px-6 py-4 border-b border-secondary-200 dark:border-white/[0.08] flex items-center justify-between">
          <h2 className="text-base font-semibold text-secondary-900 dark:text-white">Developer Account Details</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-secondary-500 hover:bg-secondary-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-44 rounded-2xl" />
            </div>
          ) : !u ? (
            <p className="text-sm text-secondary-500 text-center py-8">Unable to load user details.</p>
          ) : (
            <>
              <div className="flex items-start gap-4">
                <Avatar src={profile?.avatar} name={profile?.fullName || u.username} size="lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-secondary-900 dark:text-white truncate">
                    {profile?.fullName || u.username}
                  </h3>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400">@{u.username}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <StatusBadge status={u.role} />
                    <StatusBadge status={u.isSuspended ? 'suspended' : 'active'} />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl surface-muted space-y-2 text-xs text-secondary-600 dark:text-secondary-300">
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-secondary-400" /> {u.email}
                </p>
                {profile?.location && (
                  <p className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-secondary-400" /> {profile.location}
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-secondary-400" /> Joined{' '}
                  {new Date(u.createdAt).toLocaleDateString()}
                </p>
                {u.suspendedReason && u.isSuspended && (
                  <p className="text-rose-600 dark:text-rose-400 pt-1">
                    Suspension reason: {u.suspendedReason}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl surface-muted">
                  <p className="text-lg font-bold text-secondary-900 dark:text-white">{counts.postsCount || 0}</p>
                  <p className="text-[11px] text-secondary-500">Posts</p>
                </div>
                <div className="p-3 rounded-xl surface-muted">
                  <p className="text-lg font-bold text-secondary-900 dark:text-white">{counts.projectsCount || 0}</p>
                  <p className="text-[11px] text-secondary-500">Projects</p>
                </div>
                <div className="p-3 rounded-xl surface-muted">
                  <p className="text-lg font-bold text-secondary-900 dark:text-white">{counts.reportsAgainstCount || 0}</p>
                  <p className="text-[11px] text-secondary-500">Reports</p>
                </div>
              </div>

              {details.recentPosts?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary-500 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Recent Posts
                  </h4>
                  {details.recentPosts.map((p) => (
                    <div key={p._id} className="p-3 rounded-xl surface-muted text-xs text-secondary-700 dark:text-secondary-300">
                      <p className="line-clamp-2">{p.content}</p>
                      <span className="text-[10px] text-secondary-400">
                        {new Date(p.createdAt).toLocaleDateString()} {p.isRemoved ? '• Removed' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {details.recentProjects?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary-500 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" /> Recent Projects
                  </h4>
                  {details.recentProjects.map((pr) => (
                    <div key={pr._id} className="p-3 rounded-xl surface-muted text-xs flex justify-between items-center">
                      <span className="font-medium text-secondary-800 dark:text-secondary-200 truncate">{pr.title}</span>
                      <StatusBadge status={pr.isRemoved ? 'removed' : pr.status} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {u && u.role !== 'admin' && (
          <div className="sticky bottom-0 bg-white dark:bg-[#0d111b] px-6 py-4 border-t border-secondary-200 dark:border-white/[0.08] flex gap-2">
            <button
              type="button"
              onClick={() => onSuspendToggle(u)}
              className={`btn flex-1 text-xs ${
                u.isSuspended ? 'btn-primary' : 'btn-secondary text-amber-600 dark:text-amber-400'
              }`}
            >
              {u.isSuspended ? <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> : <Ban className="w-3.5 h-3.5 mr-1.5" />}
              {u.isSuspended ? 'Activate User' : 'Suspend User'}
            </button>
            <button
              type="button"
              onClick={() => onDeleteUser(u)}
              className="btn bg-rose-600 hover:bg-rose-700 text-white text-xs px-3"
              title="Delete user"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};

export default UserDetailsDrawer;
