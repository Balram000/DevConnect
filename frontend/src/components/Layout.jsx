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
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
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
        // ignore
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

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/discover', icon: Users, label: 'Discover' },
    { path: '/feed', icon: Sparkles, label: 'Feed' },
    { path: '/projects', icon: Briefcase, label: 'Projects' },
    { path: '/chat', icon: MessageSquare, label: 'Chat' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ path: '/admin', icon: Shield, label: 'Admin' });
  }

  return (
    <div className="min-h-screen bg-secondary-50 dark:bg-secondary-950 text-secondary-900 dark:text-secondary-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] btn btn-primary"
      >
        Skip to content
      </a>
      <nav className="bg-white/90 dark:bg-secondary-900/90 backdrop-blur-md border-b border-secondary-200 dark:border-secondary-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/dashboard" className="flex items-center space-x-2.5 group">
                <div className="w-9 h-9 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center shadow-soft group-hover:bg-primary-700 transition-colors">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold tracking-tight text-secondary-900 dark:text-white">
                  Code<span className="text-primary-600 dark:text-primary-400">Mandli</span>
                </span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 shadow-soft'
                        : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800 hover:text-secondary-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="hidden md:flex items-center space-x-3">
              {/* Global Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-secondary-200 dark:border-secondary-700 text-xs text-secondary-500 dark:text-secondary-400 hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                aria-label="Global search"
                title="Search (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Search...</span>
                <kbd className="hidden lg:inline px-1.5 py-0.5 text-[10px] rounded bg-secondary-100 dark:bg-secondary-800 text-secondary-500">
                  Ctrl+K
                </kbd>
              </button>

              {/* Theme toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 text-secondary-500 hover:text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-xl transition-colors"
                title={darkMode ? 'Light mode' : 'Dark mode'}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleNotifications}
                  className="relative p-2 text-secondary-500 hover:text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-xl transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-secondary-900 rounded-2xl shadow-medium border border-secondary-200 dark:border-secondary-800 overflow-hidden z-50">
                    <div className="p-3 border-b border-secondary-200 dark:border-secondary-800 flex items-center justify-between">
                      <span className="font-semibold text-sm text-secondary-900 dark:text-white">Notifications</span>
                      {unreadNotifications > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-primary-600 hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-secondary-100 dark:divide-secondary-800">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-secondary-500">No notifications yet</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n._id}
                            onClick={() => {
                              if (!n.isRead) handleMarkRead(n._id);
                              setNotifOpen(false);
                              if (n.relatedConversation) {
                                navigate('/chat', { state: { conversationId: n.relatedConversation._id || n.relatedConversation } });
                              } else if (n.relatedProject) {
                                navigate(`/projects/${n.relatedProject._id || n.relatedProject}`);
                              } else if (n.relatedPost) {
                                navigate('/feed');
                              } else if (n.relatedUser) {
                                navigate(`/profile/${n.relatedUser._id || n.relatedUser}`);
                              }
                            }}
                            className={`p-3 cursor-pointer hover:bg-secondary-50 dark:hover:bg-secondary-800 ${
                              !n.isRead ? 'bg-primary-50/50 dark:bg-primary-900/20' : ''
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
                      className="block p-2.5 text-center text-xs font-medium text-primary-600 hover:bg-secondary-50 dark:hover:bg-secondary-800 border-t border-secondary-200 dark:border-secondary-800"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              <Link to="/profile" className="flex items-center space-x-2.5 pl-3 border-l border-secondary-200 dark:border-secondary-800">
                <div className="w-9 h-9 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center shadow-soft">
                  <span className="text-white text-sm font-semibold">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="hidden lg:block">
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white leading-tight">{user?.username}</p>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 capitalize">{user?.role}</p>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="p-2 text-secondary-500 dark:text-secondary-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile controls */}
            <div className="md:hidden flex items-center gap-2">
              <Link to="/notifications" aria-label="Notifications" className="relative p-2 text-secondary-500 dark:text-secondary-300">
                <Bell className="w-5 h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </Link>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-secondary-500 dark:text-secondary-300 hover:text-secondary-700 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-xl"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-secondary-200 dark:border-secondary-800 bg-white dark:bg-secondary-900">
            <div className="px-4 pt-2 pb-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                        : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
                    }`}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="px-4 py-4 border-t border-secondary-200 dark:border-secondary-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center">
                  <span className="text-white font-semibold">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white">{user?.username}</p>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 capitalize">{user?.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  aria-label="Toggle theme"
                  className="p-2 text-secondary-500 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-xl"
                >
                  {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleLogout}
                  aria-label="Logout"
                  className="p-2 text-secondary-500 dark:text-secondary-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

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
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 flex items-center gap-3"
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
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 flex items-center justify-between"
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
                        className="w-full text-left p-2.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800"
                      >
                        <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">@{post.author?.username}</p>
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
