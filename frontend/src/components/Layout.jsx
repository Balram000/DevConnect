import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import useDebounce from '../hooks/useDebounce';
import { Avatar, Modal } from './ui';
import {
  Home,
  User,
  Users,
  MessageSquare,
  Briefcase,
  LogOut,
  Shield,
  Bell,
  Sparkles,
  Menu,
  X,
  CheckCheck,
  Sun,
  Moon,
  Search,
  Settings as SettingsIcon,
  Code2,
  Film,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const Layout = () => {
  const { user, logout } = useAuth();
  const { unreadNotifications, setUnreadNotifications, refreshUnreadCount } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  // Dark-first default (only switches to light if user explicitly chose 'light')
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') !== 'light');
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ developers: [], projects: [], posts: [] });
  const [searching, setSearching] = useState(false);
  const debouncedGlobalQuery = useDebounce(globalQuery, 300);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    const handleThemeEvent = (e) => {
      setDarkMode(e.detail === 'dark');
    };
    window.addEventListener('devconnect:theme', handleThemeEvent);
    return () => window.removeEventListener('devconnect:theme', handleThemeEvent);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    if (!debouncedGlobalQuery.trim()) {
      setSearchResults({ developers: [], projects: [], posts: [] });
      return;
    }
    let cancelled = false;
    const run = async () => {
      setSearching(true);
      try {
        const res = await api.get('/search', { params: { q: debouncedGlobalQuery.trim() } });
        if (!cancelled) {
          setSearchResults(res.data.data || { developers: [], projects: [], posts: [] });
        }
      } catch {
        // ignore search errors
      } finally {
        if (!cancelled) setSearching(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [debouncedGlobalQuery, searchOpen]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleNotifications = async () => {
    const nextState = !notifOpen;
    setNotifOpen(nextState);
    if (nextState) {
      try {
        const res = await api.get('/notifications?limit=8');
        setNotifications(res.data.data.data || []);
        refreshUnreadCount();
      } catch {
        // ignore
      }
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadNotifications((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navigateFromNotification = (n) => {
    if (!n.isRead) handleMarkRead(n._id);
    setNotifOpen(false);
    if (n.relatedConversation) {
      navigate('/chat', { state: { conversationId: n.relatedConversation._id || n.relatedConversation } });
    } else if (n.relatedProject) {
      navigate(`/projects/${n.relatedProject._id || n.relatedProject}`);
    } else if (n.relatedVideo) {
      navigate('/reels');
    } else if (n.relatedPost || n.relatedStory) {
      navigate('/feed');
    } else if (n.relatedUser) {
      navigate(`/profile/${n.relatedUser._id || n.relatedUser}`);
    }
  };

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/feed', icon: Sparkles, label: 'Community Feed' },
    { path: '/reels', icon: Film, label: 'Short Videos' },
    { path: '/discover', icon: Users, label: 'Discover' },
    { path: '/projects', icon: Briefcase, label: 'Projects' },
    { path: '/chat', icon: MessageSquare, label: 'Messages' },
    { path: '/notifications', icon: Bell, label: 'Notifications', badge: unreadNotifications },
    { path: '/profile', icon: User, label: 'Profile' },
    { path: '/settings', icon: SettingsIcon, label: 'Settings' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ path: '/admin', icon: Shield, label: 'Admin' });
  }

  const mobileBottomItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/feed', icon: Sparkles, label: 'Feed' },
    { path: '/reels', icon: Film, label: 'Reels' },
    { path: '/projects', icon: Briefcase, label: 'Projects' },
    { path: '/chat', icon: MessageSquare, label: 'Chat' },
  ];

  const renderNavLink = (item, onClick) => {
    const Icon = item.icon;
    const isActive =
      location.pathname === item.path ||
      (item.path !== '/dashboard' && location.pathname.startsWith(`${item.path}/`));
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={onClick}
        className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
          isActive
            ? 'bg-primary-500/15 text-primary-600 dark:text-primary-300 border border-primary-500/25 shadow-sm'
            : 'text-secondary-600 dark:text-secondary-400 border border-transparent hover:bg-secondary-100 dark:hover:bg-white/[0.05] hover:text-secondary-900 dark:hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center">
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-secondary-50 dark:bg-[#090c14] text-secondary-900 dark:text-secondary-100 transition-colors flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] btn btn-primary"
      >
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-secondary-200/80 dark:border-white/[0.07] bg-white dark:bg-[#0d111b] z-40">
        <div className="h-16 px-5 flex items-center border-b border-secondary-200/70 dark:border-white/[0.06]">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center shadow-glow">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight text-secondary-900 dark:text-white">
                Code<span className="text-primary-600 dark:text-primary-400">Mandli</span>
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => renderNavLink(item))}
        </nav>

        <div className="p-3 border-t border-secondary-200/70 dark:border-white/[0.06] space-y-2">
          <Link
            to="/profile"
            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-secondary-100 dark:hover:bg-white/[0.05] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate text-secondary-900 dark:text-white leading-tight">
                {user?.username}
              </p>
              <p className="text-[11px] text-secondary-500 dark:text-secondary-400 capitalize">
                {user?.role} account
              </p>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-secondary-500 dark:text-secondary-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-secondary-200/80 dark:border-white/[0.07] bg-white/85 dark:bg-[#0d111b]/85 backdrop-blur-md">
          <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06]"
                aria-label="Toggle menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/dashboard" className="lg:hidden flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center">
                  <Code2 className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold tracking-tight text-secondary-900 dark:text-white">
                  Code<span className="text-primary-500">Mandli</span>
                </span>
              </Link>

              <button
                onClick={() => setSearchOpen(true)}
                className="hidden sm:inline-flex items-center gap-2.5 w-64 md:w-80 px-3.5 py-2 rounded-xl border border-secondary-200 dark:border-white/[0.08] bg-secondary-50/80 dark:bg-white/[0.03] text-xs text-secondary-500 dark:text-secondary-400 hover:border-primary-500/40 transition-colors"
                aria-label="Global search"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="flex-1 text-left truncate">Quick find...</span>
                <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-secondary-200/70 dark:bg-white/[0.08] text-secondary-500 dark:text-secondary-400">
                  Ctrl+K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen(true)}
                className="sm:hidden p-2 rounded-xl text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06]"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>

              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06] rounded-xl transition-colors"
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleNotifications}
                  className="relative p-2 text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06] rounded-xl transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-primary-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#131826] rounded-2xl shadow-medium border border-secondary-200 dark:border-white/[0.09] overflow-hidden z-50">
                    <div className="p-3 border-b border-secondary-200 dark:border-white/[0.08] flex items-center justify-between">
                      <span className="font-semibold text-sm text-secondary-900 dark:text-white">Notifications</span>
                      {unreadNotifications > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-primary-500 hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-secondary-100 dark:divide-white/[0.06]">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-secondary-500">No notifications yet</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n._id}
                            onClick={() => navigateFromNotification(n)}
                            className={`p-3 cursor-pointer hover:bg-secondary-50 dark:hover:bg-white/[0.04] ${
                              !n.isRead ? 'bg-primary-500/10' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-secondary-900 dark:text-white">{n.title}</p>
                            <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-secondary-400 mt-1">
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block p-2.5 text-center text-xs font-medium text-primary-500 hover:bg-secondary-50 dark:hover:bg-white/[0.04] border-t border-secondary-200 dark:border-white/[0.08]"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              <Link
                to="/settings"
                className="hidden sm:inline-flex p-2 text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-white/[0.06] rounded-xl transition-colors"
                aria-label="Settings"
              >
                <SettingsIcon className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#0d111b] border-r border-secondary-200 dark:border-white/[0.08] flex flex-col shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-secondary-200 dark:border-white/[0.07]">
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center">
                  <Code2 className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-secondary-900 dark:text-white">
                  Code<span className="text-primary-500">Mandli</span>
                </span>
              </Link>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-secondary-500 hover:bg-secondary-100 dark:hover:bg-white/[0.06]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1 flex flex-col">
              <div className="space-y-1 flex-1">
                {navItems.map((item) => renderNavLink(item, () => setMobileMenuOpen(false)))}
              </div>
              <div className="pt-4 mt-4 border-t border-secondary-200 dark:border-white/[0.07]">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="btn btn-secondary w-full text-red-500 hover:text-red-600"
                >
                  <LogOut className="w-4 h-4 mr-2" /> Sign out
                </button>
              </div>
            </nav>
          </div>
          <div className="flex-1 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-[#0d111b]/95 backdrop-blur-md border-t border-secondary-200 dark:border-white/[0.08] flex items-center justify-around px-2">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            location.pathname === item.path ||
            (item.path !== '/dashboard' && location.pathname.startsWith(`${item.path}/`));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? 'text-primary-600 dark:text-primary-400' : 'text-secondary-500 dark:text-secondary-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search CodeMandli"
        icon={Search}
        maxWidth="xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              autoFocus
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Search developers, projects, skills, or #hashtags..."
              className="input pl-10"
            />
          </div>

          {searching ? (
            <p className="text-sm text-secondary-500 dark:text-secondary-400 text-center py-6">Searching...</p>
          ) : !globalQuery.trim() ? (
            <p className="text-sm text-secondary-500 dark:text-secondary-400 text-center py-6">
              Type a keyword to search across developers, projects, and posts.
            </p>
          ) : (
            <div className="max-h-96 overflow-y-auto space-y-5">
              {searchResults.developers?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400 mb-2">
                    Developers
                  </p>
                  <div className="space-y-1.5">
                    {searchResults.developers.map((d) => (
                      <button
                        key={d._id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/profile/${d.user?._id}`);
                        }}
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-white/[0.07] flex items-center gap-3"
                      >
                        <Avatar src={d.avatar} name={d.fullName || d.user?.username} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-secondary-900 dark:text-white">
                            {d.fullName || d.user?.username}
                          </p>
                          <p className="text-xs text-secondary-500 dark:text-secondary-400">@{d.user?.username}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.projects?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400 mb-2">
                    Projects
                  </p>
                  <div className="space-y-1.5">
                    {searchResults.projects.map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/projects/${p._id}`);
                        }}
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-white/[0.07] flex items-center justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium text-secondary-900 dark:text-white">{p.title}</p>
                          <p className="text-xs text-secondary-500 dark:text-secondary-400">by @{p.owner?.username}</p>
                        </div>
                        <span className="badge badge-accent">{p.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.posts?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400 mb-2">
                    Posts
                  </p>
                  <div className="space-y-1.5">
                    {searchResults.posts.map((post) => (
                      <button
                        key={post._id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/feed');
                        }}
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-white/[0.07]"
                      >
                        <p className="text-xs font-semibold text-primary-500">@{post.author?.username}</p>
                        <p className="text-sm text-secondary-700 dark:text-secondary-300 line-clamp-1">{post.content}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.developers?.length === 0 &&
                searchResults.projects?.length === 0 &&
                searchResults.posts?.length === 0 && (
                  <p className="text-sm text-secondary-500 dark:text-secondary-400 text-center py-6">
                    No matching results found for &ldquo;{globalQuery}&rdquo;.
                  </p>
                )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Layout;
