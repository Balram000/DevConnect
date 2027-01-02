import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  User,
  Lock,
  Bell,
  Palette,
  Shield,
  Github,
  LogOut,
  Sun,
  Moon,
  Save,
  KeyRound,
  CheckCircle2,
  Unlock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../utils/api';

const SECTIONS = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'profile', label: 'Profile', icon: CheckCircle2 },
  { id: 'security', label: 'Password & Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'theme', label: 'Appearance', icon: Palette },
  { id: 'privacy', label: 'Privacy & Blocked', icon: Shield },
  { id: 'connected', label: 'Connected Accounts', icon: Github },
];

const Settings = () => {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();

  const [active, setActive] = useState('account');
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    fullName: '',
    bio: '',
    location: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    githubUsername: '',
  });
  const [accountForm, setAccountForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [theme, setTheme] = useState(() => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark'));
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('devconnect_notif_prefs') || '') || {
        messages: true,
        mentions: true,
        connections: true,
        stories: true,
      };
    } catch {
      return { messages: true, mentions: true, connections: true, stories: true };
    }
  });

  useEffect(() => {
    api
      .get('/profiles/me')
      .then((res) => {
        const p = res.data?.data;
        if (p) {
          setProfile({
            fullName: p.fullName || '',
            bio: p.bio || '',
            location: p.location || '',
            githubUrl: p.socialLinks?.github || p.githubUrl || '',
            linkedinUrl: p.socialLinks?.linkedin || p.linkedinUrl || '',
            portfolioUrl: p.socialLinks?.portfolio || p.portfolioUrl || '',
            githubUsername: p.githubUsername || '',
          });
        }
      })
      .catch(() => {});

    api
      .get('/users/blocked')
      .then((res) => setBlockedUsers(res.data?.data || []))
      .catch(() => setBlockedUsers([]));
  }, []);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    const uid = user?._id || user?.id;
    if (!uid) return;
    setSaving(true);
    try {
      const res = await api.put(`/users/${uid}`, {
        username: accountForm.username.trim(),
        email: accountForm.email.trim(),
      });
      if (setUser && res.data?.data) {
        setUser(res.data.data);
        localStorage.setItem('user', JSON.stringify(res.data.data));
      }
      toast.success('Account updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update account'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profiles/me', {
        fullName: profile.fullName.trim(),
        bio: profile.bio.trim(),
        location: profile.location.trim(),
        githubUsername: profile.githubUsername.trim(),
        socialLinks: {
          github: profile.githubUrl.trim(),
          linkedin: profile.linkedinUrl.trim(),
          portfolio: profile.portfolioUrl.trim(),
        },
      });
      toast.success('Profile preferences saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res.data?.data?.token) {
        localStorage.setItem('token', res.data.data.token);
      }
      toast.success('Password updated successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (targetId) => {
    try {
      await api.delete(`/users/${targetId}/block`);
      setBlockedUsers((prev) => prev.filter((u) => u._id !== targetId));
      toast.success('User unblocked');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to unblock user'));
    }
  };

  const applyTheme = (next) => {
    setTheme(next);
    localStorage.setItem('theme', next);
    if (next === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    window.dispatchEvent(new CustomEvent('devconnect:theme', { detail: next }));
    toast.success(`Switched to ${next} theme`);
  };

  const toggleNotifPref = (key) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('devconnect_notif_prefs', JSON.stringify(next));
      return next;
    });
  };

  const handleLogout = async () => {
    if (!window.confirm('Sign out of DevConnect on this device?')) return;
    await logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-secondary-900 dark:text-white">Settings</h1>
        <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
          Manage your account, security, privacy, notifications, and workspace appearance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <nav className="card p-2 h-fit space-y-1">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-primary-500/15 text-primary-600 dark:text-primary-300 border border-primary-500/20'
                    : 'text-secondary-600 dark:text-secondary-400 hover:bg-secondary-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {s.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-secondary-200 dark:border-white/[0.07]">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </nav>

        <div className="lg:col-span-3 card p-6">
          {active === 'account' && (
            <form onSubmit={handleSaveAccount} className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Account Settings</h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Username</label>
                <input
                  required
                  value={accountForm.username}
                  onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Email Address</label>
                <input
                  required
                  type="email"
                  value={accountForm.email}
                  onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                  className="input"
                />
              </div>
              <button disabled={saving} className="btn btn-primary">
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Account'}
              </button>
            </form>
          )}

          {active === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Profile Details</h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Full Name</label>
                <input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Bio</label>
                <textarea
                  rows={3}
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Location</label>
                <input
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className="input"
                />
              </div>
              <button disabled={saving} className="btn btn-primary">
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}

          {active === 'security' && (
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary-500" /> Password & Security
              </h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Current Password</label>
                <input
                  required
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">New Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Confirm New Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="input"
                />
              </div>
              <button disabled={saving} className="btn btn-primary">
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {active === 'notifications' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Notification Preferences</h2>
              {[
                { key: 'messages', label: 'Direct Messages', desc: 'Alert me when someone sends a message in Chat.' },
                { key: 'mentions', label: '@Mentions & Comments', desc: 'Notify me when developers mention or reply to me.' },
                { key: 'connections', label: 'Connection & Project Requests', desc: 'Alerts for networking and collaboration invites.' },
                { key: 'stories', label: 'Stories & Short Videos', desc: 'Alerts for story reactions, replies, and video activity.' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 p-4 rounded-xl surface-muted">
                  <div>
                    <p className="text-sm font-medium text-secondary-900 dark:text-white">{item.label}</p>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleNotifPref(item.key)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                      notifPrefs[item.key] ? 'bg-primary-600' : 'bg-secondary-300 dark:bg-secondary-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        notifPrefs[item.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {active === 'theme' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Appearance</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={() => applyTheme('dark')}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    theme === 'dark'
                      ? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/30'
                      : 'border-secondary-200 dark:border-white/[0.08]'
                  }`}
                >
                  <Moon className="w-6 h-6 text-primary-400 mb-3" />
                  <p className="font-semibold text-secondary-900 dark:text-white">Dark Mode (Default)</p>
                  <p className="text-xs text-secondary-500 mt-1">Deep charcoal surfaces with electric indigo accents.</p>
                </button>
                <button
                  onClick={() => applyTheme('light')}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    theme === 'light'
                      ? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/30'
                      : 'border-secondary-200 dark:border-white/[0.08]'
                  }`}
                >
                  <Sun className="w-6 h-6 text-amber-500 mb-3" />
                  <p className="font-semibold text-secondary-900 dark:text-white">Light Mode</p>
                  <p className="text-xs text-secondary-500 mt-1">Crisp white cards for bright daylight environments.</p>
                </button>
              </div>
            </div>
          )}

          {active === 'privacy' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Privacy & Blocked Users</h2>
              {blockedUsers.length === 0 ? (
                <p className="text-sm text-secondary-500 p-4 rounded-xl surface-muted">
                  You have not blocked any developers.
                </p>
              ) : (
                <div className="space-y-2">
                  {blockedUsers.map((b) => (
                    <div key={b._id} className="flex items-center justify-between p-3 rounded-xl surface-muted">
                      <span className="text-sm font-medium">@{b.username}</span>
                      <button onClick={() => handleUnblock(b._id)} className="btn btn-secondary py-1.5 px-3 text-xs">
                        <Unlock className="w-3.5 h-3.5 mr-1.5" /> Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {active === 'connected' && (
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Connected Accounts</h2>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">GitHub Username</label>
                <input
                  placeholder="octocat"
                  value={profile.githubUsername}
                  onChange={(e) => setProfile({ ...profile, githubUsername: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">GitHub Profile URL</label>
                <input
                  placeholder="https://github.com/username"
                  value={profile.githubUrl}
                  onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">LinkedIn URL</label>
                <input
                  placeholder="https://linkedin.com/in/username"
                  value={profile.linkedinUrl}
                  onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">Portfolio Website</label>
                <input
                  placeholder="https://yourportfolio.dev"
                  value={profile.portfolioUrl}
                  onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
                  className="input"
                />
              </div>
              <button disabled={saving} className="btn btn-primary">
                <Save className="w-4 h-4 mr-2" /> Save Connected Links
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
