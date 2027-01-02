import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Briefcase,
  MessageSquare,
  ShieldAlert,
  BarChart3,
  KeyRound,
  History,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Code2,
  X,
} from 'lucide-react';

export const ADMIN_NAV_GROUPS = [
  {
    title: 'MAIN',
    items: [
      { id: 'overview', path: '/admin', label: 'Overview', icon: LayoutDashboard },
      { id: 'users', path: '/admin/users', label: 'User Management', icon: Users },
      { id: 'posts', path: '/admin/posts', label: 'Posts Management', icon: FileText },
      { id: 'projects', path: '/admin/projects', label: 'Projects Management', icon: Briefcase },
      { id: 'comments', path: '/admin/comments', label: 'Comments Management', icon: MessageSquare },
      { id: 'reports', path: '/admin/reports', label: 'Reports & Moderation', icon: ShieldAlert, badgeKey: 'reports' },
      { id: 'analytics', path: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { id: 'roles', path: '/admin/roles', label: 'Roles & Permissions', icon: KeyRound },
      { id: 'audit-logs', path: '/admin/audit-logs', label: 'Activity Logs', icon: History },
      { id: 'settings', path: '/admin/settings', label: 'Platform Settings', icon: Settings },
    ],
  },
];

const AdminSidebar = ({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  pendingReportsCount = 0,
  onLogout,
}) => {
  const location = useLocation();

  const isRouteActive = (path) => {
    if (path === '/admin') return location.pathname === '/admin' || location.pathname === '/admin/overview';
    return location.pathname.startsWith(path);
  };

  const renderLinks = (isCollapsed, onLinkClick) => (
    <div className="space-y-6">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.title}>
          {!isCollapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest uppercase text-slate-500">
              {group.title}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.path);
              const badgeCount = item.badgeKey === 'reports' ? pendingReportsCount : 0;

              return (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={onLinkClick}
                  title={isCollapsed ? item.label : undefined}
                  className={`group relative flex items-center ${
                    isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 border border-transparent hover:bg-white/[0.05] hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {badgeCount > 0 && (
                    <span
                      className={`${
                        isCollapsed ? 'absolute top-1.5 right-1.5 w-2 h-2 p-0' : 'px-1.5 h-5 min-w-[20px]'
                      } rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center`}
                    >
                      {!isCollapsed && (badgeCount > 99 ? '99+' : badgeCount)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* Desktop Dark SaaS Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-[#0b0f19] border-r border-white/[0.08] text-slate-200 transition-all duration-200 shrink-0 z-40 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.07]">
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="text-sm font-bold text-white tracking-tight block">CodeMandli</span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-400">
                  Admin Console
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">{renderLinks(collapsed)}</nav>

        <div className="p-3 border-t border-white/[0.07] space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-white/[0.03]">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">@{user?.username}</p>
                <p className="text-[10px] text-indigo-400 uppercase tracking-wider">Administrator</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Sign out' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center' : 'justify-center gap-2'
            } px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full bg-[#0b0f19] border-r border-white/[0.08] text-slate-200 flex flex-col shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.07]">
              <Link to="/admin" onClick={onCloseMobile} className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                  <Code2 className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-bold text-white">CodeMandli Admin</span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close admin menu"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white/[0.07]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">{renderLinks(false, onCloseMobile)}</nav>
            <div className="p-4 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className="w-full btn btn-secondary text-xs text-rose-400"
              >
                <LogOut className="w-4 h-4 mr-1.5" /> Sign out
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/60 backdrop-blur-sm" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
};

export default AdminSidebar;
