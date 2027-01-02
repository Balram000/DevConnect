import { Link } from 'react-router-dom';
import { Menu, Bell, Sun, Moon, ArrowLeft, Shield } from 'lucide-react';

const AdminHeader = ({
  title,
  subtitle,
  pendingReportsCount = 0,
  darkMode,
  onToggleDarkMode,
  onOpenMobileMenu,
}) => (
  <header className="sticky top-0 z-30 h-16 border-b border-secondary-200 dark:border-white/[0.07] bg-white/90 dark:bg-[#0d111b]/90 backdrop-blur-md">
    <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open admin menu"
          className="lg:hidden p-2 rounded-xl text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 items-center justify-center shrink-0">
          <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-secondary-900 dark:text-white truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate hidden sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/admin/reports"
          title="Pending moderation reports"
          className="relative p-2 rounded-xl text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06] transition-colors"
        >
          <Bell className="w-4 h-4" />
          {pendingReportsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
              {pendingReportsCount > 99 ? '99+' : pendingReportsCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Toggle admin theme"
          className="p-2 rounded-xl text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06] transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Link
          to="/dashboard"
          className="btn btn-secondary text-xs py-1.5 px-3 gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Back to App</span>
        </Link>
      </div>
    </div>
  </header>
);

export default AdminHeader;
