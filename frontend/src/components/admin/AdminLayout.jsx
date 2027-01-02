import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import adminApi from '../../services/adminApi';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';

const SECTION_META = {
  '/admin': { title: 'Overview', subtitle: 'Real-time platform metrics, growth trends, and system health' },
  '/admin/overview': { title: 'Overview', subtitle: 'Real-time platform metrics, growth trends, and system health' },
  '/admin/users': { title: 'User Management', subtitle: 'Inspect developer accounts, roles, and moderation actions' },
  '/admin/posts': { title: 'Posts Management', subtitle: 'Review, moderate, and restore community posts' },
  '/admin/projects': { title: 'Projects Management', subtitle: 'Manage collaborative developer repositories and listings' },
  '/admin/comments': { title: 'Comments Management', subtitle: 'Moderate discussion comments and replies' },
  '/admin/reports': { title: 'Reports & Moderation', subtitle: 'Triage flagged users and content with full audit history' },
  '/admin/analytics': { title: 'Analytics', subtitle: 'Historical growth, engagement, and category breakdowns' },
  '/admin/roles': { title: 'Roles & Permissions', subtitle: 'Enforce RBAC policies and safeguard administrator access' },
  '/admin/audit-logs': { title: 'Activity Logs', subtitle: 'Immutable record of administrative actions and system events' },
  '/admin/settings': { title: 'Platform Settings', subtitle: 'Configure global behavior, moderation, and notification rules' },
};

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingReportsCount, setPendingReportsCount] = useState(0);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const refreshPendingReports = useCallback(async () => {
    try {
      const res = await adminApi.getStats('7d');
      setPendingReportsCount(res.data?.data?.totalReports || 0);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    refreshPendingReports();
  }, [refreshPendingReports, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const meta = SECTION_META[location.pathname] || SECTION_META['/admin'];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090c14] text-secondary-900 dark:text-secondary-100 flex">
      <AdminSidebar
        user={user}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((p) => !p)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        pendingReportsCount={pendingReportsCount}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <AdminHeader
          title={meta.title}
          subtitle={meta.subtitle}
          pendingReportsCount={pendingReportsCount}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet context={{ refreshPendingReports }} />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
