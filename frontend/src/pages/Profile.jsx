import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { uploadSingleFile, getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Avatar, DetailSkeleton, EmptyState, Modal, ShortVideosStrip } from '../components/ui';
import {
  MapPin,
  Github,
  Linkedin,
  Globe,
  Edit,
  Sparkles,
  Briefcase,
  Calendar,
  X,
  Plus,
  Trash2,
  Camera,
  Users,
  MessageSquare,
  UserPlus,
  Check,
  UserMinus,
  Lock,
  Flag,
  Ban,
  Star,
  GitFork,
} from 'lucide-react';

const extractGithubUsername = (url = '') => {
  const match = String(url).trim().match(/github\.com\/([a-zA-Z0-9-]+)(?:\/|$)/i);
  return match ? match[1] : '';
};

const Profile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isOwnProfile = !userId || userId === currentUser?.id || userId === currentUser?._id;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('overview');
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [formData, setFormData] = useState({
    fullName: '',
    bio: '',
    location: '',
    avatar: '',
    coverImage: '',
    skills: [],
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    experience: [],
    education: [],
  });

  const [newSkill, setNewSkill] = useState('');
  const [showExperienceForm, setShowExperienceForm] = useState(false);
  const [showEducationForm, setShowEducationForm] = useState(false);
  const [newExperience, setNewExperience] = useState({
    title: '',
    company: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  });
  const [newEducation, setNewEducation] = useState({
    school: '',
    degree: '',
    field: '',
    startDate: '',
    endDate: '',
  });

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [githubData, setGithubData] = useState(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  useEffect(() => {
    const ghUser = extractGithubUsername(profile?.githubUrl);
    if (!ghUser) {
      setGithubData(null);
      return;
    }
    let cancelled = false;
    const loadGithub = async () => {
      setGithubLoading(true);
      try {
        const res = await api.get(`/github/${ghUser}`);
        if (!cancelled) setGithubData(res.data.data);
      } catch {
        if (!cancelled) setGithubData(null);
      } finally {
        if (!cancelled) setGithubLoading(false);
      }
    };
    loadGithub();
    return () => {
      cancelled = true;
    };
  }, [profile?.githubUrl]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const endpoint = isOwnProfile ? '/profiles/me' : `/profiles/${userId}`;
      const response = await api.get(endpoint);
      const data = response.data.data;
      setProfile(data);
      setFormData({
        fullName: data.fullName || '',
        bio: data.bio || '',
        location: data.location || '',
        avatar: data.avatar || '',
        coverImage: data.coverImage || '',
        skills: data.skills || [],
        githubUrl: data.githubUrl || '',
        linkedinUrl: data.linkedinUrl || '',
        portfolioUrl: data.portfolioUrl || '',
        experience: data.experience || [],
        education: data.education || [],
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load profile'));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put('/profiles/me', formData);
      setProfile(res.data.data);
      toast.success('Profile updated successfully');
      setEditing(false);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB');
      return;
    }

    setUploadingAvatar(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadSingleFile(file, setUploadProgress);
      const updatedForm = { ...formData, avatar: uploaded.url };
      setFormData(updatedForm);
      const res = await api.put('/profiles/me', { avatar: uploaded.url });
      setProfile(res.data.data);
      toast.success('Profile picture updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload image'));
    } finally {
      setUploadingAvatar(false);
      setUploadProgress(0);
    }
  };

  const handleCoverChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Cover image must be smaller than 5MB');
      return;
    }

    setUploadingCover(true);
    try {
      const uploaded = await uploadSingleFile(file);
      setFormData((prev) => ({ ...prev, coverImage: uploaded.url }));
      const res = await api.put('/profiles/me', { coverImage: uploaded.url });
      setProfile(res.data.data);
      toast.success('Cover image updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload cover image'));
    } finally {
      setUploadingCover(false);
    }
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData({ ...formData, skills: [...formData.skills, trimmed] });
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove) => {
    setFormData({ ...formData, skills: formData.skills.filter((s) => s !== skillToRemove) });
  };

  const handleAddExperience = (e) => {
    e.preventDefault();
    if (!newExperience.title || !newExperience.company || !newExperience.startDate) {
      toast.error('Title, company, and start date are required');
      return;
    }
    setFormData({
      ...formData,
      experience: [...formData.experience, newExperience],
    });
    setNewExperience({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });
    setShowExperienceForm(false);
  };

  const removeExperience = (idx) => {
    setFormData({
      ...formData,
      experience: formData.experience.filter((_, i) => i !== idx),
    });
  };

  const handleAddEducation = (e) => {
    e.preventDefault();
    if (!newEducation.school || !newEducation.degree) {
      toast.error('School and degree are required');
      return;
    }
    setFormData({
      ...formData,
      education: [...formData.education, newEducation],
    });
    setNewEducation({ school: '', degree: '', field: '', startDate: '', endDate: '' });
    setShowEducationForm(false);
  };

  const removeEducation = (idx) => {
    setFormData({
      ...formData,
      education: formData.education.filter((_, i) => i !== idx),
    });
  };

  const handleConnectionAction = async (action) => {
    const targetUserId = profile?.user?._id;
    try {
      if (action === 'connect') {
        await api.post(`/connections/${targetUserId}/request`);
        toast.success('Connection request sent');
      } else if (action === 'cancel') {
        await api.delete(`/connections/${profile.connectionId}/cancel`);
        toast.success('Request cancelled');
      } else if (action === 'accept') {
        await api.put(`/connections/${profile.connectionId}/accept`);
        toast.success('Connection accepted');
      } else if (action === 'remove') {
        await api.delete(`/connections/${targetUserId}`);
        toast.success('Connection removed');
      }
      fetchProfile();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Action failed'));
    }
  };

  const handleStartChat = async () => {
    try {
      const res = await api.post('/chat/conversations', {
        participantIds: [profile.user._id],
        isGroup: false,
      });
      navigate('/chat', { state: { conversationId: res.data.data._id } });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to start conversation'));
    }
  };

  const handleReportUser = async () => {
    const reason = window.prompt('Reason for reporting this user:');
    if (!reason || !reason.trim()) return;
    try {
      await api.post('/reports', { reportedUser: profile.user._id, reason });
      toast.success('Report submitted to administrators');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit report'));
    }
  };

  const handleToggleBlock = async () => {
    const targetId = profile?.user?._id;
    if (!targetId) return;
    try {
      if (profile.isBlocked) {
        await api.delete(`/users/${targetId}/block`);
        toast.success('User unblocked');
      } else {
        await api.post(`/users/${targetId}/block`);
        toast.success('User blocked');
      }
      fetchProfile();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update block status'));
    }
  };

  const openBlockedUsersModal = async () => {
    setShowBlockedModal(true);
    try {
      const res = await api.get('/users/blocked');
      setBlockedUsers(res.data.data || []);
    } catch {
      setBlockedUsers([]);
    }
  };

  const handleUnblockFromList = async (targetId) => {
    try {
      await api.delete(`/users/${targetId}/block`);
      setBlockedUsers((prev) => prev.filter((u) => u._id !== targetId));
      toast.success('User unblocked');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to unblock user'));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/change-password', passwordForm);
      if (res.data?.data?.token) {
        localStorage.setItem('token', res.data.data.token);
      }
      toast.success('Password updated successfully');
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update password'));
    }
  };

  const calculateCompletion = () => {
    const checks = [
      Boolean(profile?.fullName),
      Boolean(profile?.bio),
      Boolean(profile?.location),
      Boolean(profile?.avatar),
      (profile?.skills?.length || 0) > 0,
      Boolean(profile?.githubUrl || profile?.linkedinUrl || profile?.portfolioUrl),
      (profile?.experience?.length || 0) > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!profile) {
    return (
      <EmptyState
        icon={Users}
        title="Profile not found"
        description="This developer profile could not be loaded."
        action={
          <button onClick={() => navigate('/discover')} className="btn btn-primary">
            Browse Developers
          </button>
        }
      />
    );
  }

  const profileUser = profile.user || currentUser;
  const memberSince = profileUser?.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : 'N/A';

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
            {isOwnProfile ? 'My Profile' : `${profile.fullName || profileUser?.username}'s Profile`}
          </h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">
            {isOwnProfile ? 'Manage your professional developer profile' : `@${profileUser?.username}`}
          </p>
        </div>

        {isOwnProfile ? (
          <div className="flex flex-wrap gap-3">
            <button
              onClick={openBlockedUsersModal}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Ban className="w-4 h-4" />
              Blocked
            </button>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Change Password
            </button>
            <button
              onClick={() => setEditing(!editing)}
              className="btn btn-primary flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              {editing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {profile.connectionStatus === 'none' && !profile.isBlocked && (
              <button onClick={() => handleConnectionAction('connect')} className="btn btn-primary flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Connect
              </button>
            )}
            {profile.connectionStatus === 'pending_sent' && (
              <button onClick={() => handleConnectionAction('cancel')} className="btn btn-secondary flex items-center gap-2">
                <X className="w-4 h-4" />
                Cancel Request
              </button>
            )}
            {profile.connectionStatus === 'pending_received' && (
              <button onClick={() => handleConnectionAction('accept')} className="btn btn-primary flex items-center gap-2">
                <Check className="w-4 h-4" />
                Accept Request
              </button>
            )}
            {profile.connectionStatus === 'connected' && (
              <button onClick={() => handleConnectionAction('remove')} className="btn btn-secondary flex items-center gap-2">
                <UserMinus className="w-4 h-4" />
                Connected
              </button>
            )}
            {!profile.isBlocked && (
              <button onClick={handleStartChat} className="btn btn-accent flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Message
              </button>
            )}
            <button
              onClick={handleToggleBlock}
              className={`btn btn-secondary text-sm flex items-center gap-1.5 ${
                profile.isBlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
              title={profile.isBlocked ? 'Unblock user' : 'Block user'}
            >
              <Ban className="w-4 h-4" />
              {profile.isBlocked ? 'Unblock' : 'Block'}
            </button>
            <button onClick={handleReportUser} className="btn btn-ghost text-red-600 dark:text-red-400 flex items-center gap-1" title="Report User">
              <Flag className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Profile Card */}
      <div className="card overflow-hidden">
        <div className="h-36 sm:h-44 bg-gradient-to-r from-primary-600 to-accent-600 dark:from-primary-800 dark:to-accent-800 relative overflow-hidden">
          {(editing ? formData.coverImage : profile.coverImage) && (
            <img
              src={editing ? formData.coverImage : profile.coverImage}
              alt="Profile cover"
              className="w-full h-full object-cover"
            />
          )}
          {isOwnProfile && (
            <>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-black/50 hover:bg-black/70 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploadingCover ? 'Uploading...' : 'Change Cover'}
              </button>
            </>
          )}
        </div>

        <div className="px-6 pb-6">
          {/* Avatar */}
          <div className="relative -mt-14 mb-6 flex items-end gap-4">
            <div className="relative">
              <Avatar
                src={editing ? formData.avatar : profile.avatar}
                name={profile.fullName || profileUser?.username}
                size="xl"
                className="ring-4 ring-white dark:ring-secondary-900 rounded-2xl"
              />

              {isOwnProfile && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="absolute -bottom-2 -right-2 p-2.5 bg-white dark:bg-secondary-800 border border-secondary-200 dark:border-secondary-700 rounded-xl shadow-soft hover:bg-secondary-50 dark:hover:bg-secondary-700 transition-colors"
                    title="Upload profile picture"
                    aria-label="Upload profile picture"
                  >
                    <Camera className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  </button>
                </>
              )}
            </div>
            {uploadingAvatar && (
              <div className="text-xs text-primary-600 dark:text-primary-400 font-medium mb-2">
                Uploading avatar... {uploadProgress}%
              </div>
            )}
          </div>

          {/* Name, Username & Location */}
          <div className="mb-6 space-y-3">
            {editing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary-500 dark:text-secondary-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="input text-lg font-bold"
                    placeholder="Full Name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-500 dark:text-secondary-400 mb-1">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="input"
                    placeholder="City, Country (e.g. San Francisco, CA)"
                  />
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-2xl font-bold text-secondary-900 dark:text-white">
                  {profile?.fullName || profileUser?.username}
                </h2>
                <p className="text-secondary-500 dark:text-secondary-400 flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-primary-600 dark:text-primary-400 font-medium">@{profileUser?.username}</span>
                  {profile?.location && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {profile.location}
                      </span>
                    </>
                  )}
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {profile?.connectionsCount || 0} connections
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Bio */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-2">Bio</label>
            {editing ? (
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="input"
                rows={3}
                maxLength={500}
                placeholder="Tell other developers about your expertise, stack, and interests..."
              />
            ) : (
              <p className="text-secondary-600 dark:text-secondary-300 leading-relaxed">
                {profile?.bio || 'No bio added yet.'}
              </p>
            )}
          </div>

          {/* Skills */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-3">Technical Skills</label>
            {editing ? (
              <div>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                    className="input flex-1"
                    placeholder="Add a skill (e.g. React, Node.js, Docker)"
                  />
                  <button type="button" onClick={addSkill} className="btn btn-primary">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.skills.map((skill, index) => (
                    <span key={index} className="badge badge-primary flex items-center gap-1">
                      {skill}
                      <button type="button" onClick={() => removeSkill(skill)} className="ml-1 hover:text-red-600">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(profile?.skills || []).map((skill, index) => (
                  <span key={index} className="badge badge-primary">
                    {skill}
                  </span>
                ))}
                {(profile?.skills || []).length === 0 && (
                  <p className="text-secondary-400 dark:text-secondary-500 text-sm">No skills added yet</p>
                )}
              </div>
            )}
          </div>

          {/* Social Links */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-3">Links & Portfolio</label>
            {editing ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Github className="w-5 h-5 text-secondary-400" />
                  <input
                    type="url"
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    className="input flex-1"
                    placeholder="https://github.com/username"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Linkedin className="w-5 h-5 text-secondary-400" />
                  <input
                    type="url"
                    value={formData.linkedinUrl}
                    onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                    className="input flex-1"
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-secondary-400" />
                  <input
                    type="url"
                    value={formData.portfolioUrl}
                    onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                    className="input flex-1"
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                {profile?.githubUrl && (
                  <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-sm gap-2">
                    <Github className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>
                )}
                {profile?.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-sm gap-2">
                    <Linkedin className="w-4 h-4" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {profile?.portfolioUrl && (
                  <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-sm gap-2">
                    <Globe className="w-4 h-4" />
                    <span>Portfolio</span>
                  </a>
                )}
                {!profile?.githubUrl && !profile?.linkedinUrl && !profile?.portfolioUrl && (
                  <p className="text-secondary-400 dark:text-secondary-500 text-sm">No social links added yet</p>
                )}
              </div>
            )}
          </div>

          {/* Experience */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300">Experience</label>
              {editing && (
                <button
                  type="button"
                  onClick={() => setShowExperienceForm(!showExperienceForm)}
                  className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Add Experience
                </button>
              )}
            </div>

            {editing && showExperienceForm && (
              <form onSubmit={handleAddExperience} className="p-4 mb-4 rounded-xl surface-muted space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Role / Title *"
                    className="input"
                    value={newExperience.title}
                    onChange={(e) => setNewExperience({ ...newExperience, title: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Company *"
                    className="input"
                    value={newExperience.company}
                    onChange={(e) => setNewExperience({ ...newExperience, company: e.target.value })}
                  />
                  <input
                    type="date"
                    className="input"
                    value={newExperience.startDate}
                    onChange={(e) => setNewExperience({ ...newExperience, startDate: e.target.value })}
                  />
                  <input
                    type="date"
                    disabled={newExperience.current}
                    className="input"
                    value={newExperience.endDate}
                    onChange={(e) => setNewExperience({ ...newExperience, endDate: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-secondary-700 dark:text-secondary-300">
                  <input
                    type="checkbox"
                    checked={newExperience.current}
                    onChange={(e) => setNewExperience({ ...newExperience, current: e.target.checked, endDate: '' })}
                  />
                  I currently work here
                </label>
                <textarea
                  placeholder="Description"
                  className="input"
                  rows={2}
                  value={newExperience.description}
                  onChange={(e) => setNewExperience({ ...newExperience, description: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowExperienceForm(false)} className="btn btn-secondary text-sm py-1.5">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary text-sm py-1.5">
                    Add
                  </button>
                </div>
              </form>
            )}

            {(editing ? formData.experience : profile?.experience || []).length === 0 ? (
              <p className="text-secondary-400 dark:text-secondary-500 text-sm">No experience added yet</p>
            ) : (
              <div className="space-y-3">
                {(editing ? formData.experience : profile?.experience || []).map((exp, index) => (
                  <div key={index} className="p-4 rounded-xl surface-muted flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-secondary-900 dark:text-white">{exp.title}</p>
                      <p className="text-sm text-secondary-600 dark:text-secondary-300">{exp.company}</p>
                      <p className="text-xs text-secondary-400 dark:text-secondary-500 mt-1">
                        {new Date(exp.startDate).toLocaleDateString()} -{' '}
                        {exp.current ? 'Present' : exp.endDate ? new Date(exp.endDate).toLocaleDateString() : 'N/A'}
                      </p>
                      {exp.description && <p className="text-sm text-secondary-600 dark:text-secondary-300 mt-2">{exp.description}</p>}
                    </div>
                    {editing && (
                      <button type="button" onClick={() => removeExperience(index)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Education */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300">Education</label>
              {editing && (
                <button
                  type="button"
                  onClick={() => setShowEducationForm(!showEducationForm)}
                  className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Add Education
                </button>
              )}
            </div>

            {editing && showEducationForm && (
              <form onSubmit={handleAddEducation} className="p-4 mb-4 rounded-xl surface-muted space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="School / University *"
                    className="input"
                    value={newEducation.school}
                    onChange={(e) => setNewEducation({ ...newEducation, school: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Degree *"
                    className="input"
                    value={newEducation.degree}
                    onChange={(e) => setNewEducation({ ...newEducation, degree: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Field of study"
                    className="input"
                    value={newEducation.field}
                    onChange={(e) => setNewEducation({ ...newEducation, field: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      className="input"
                      value={newEducation.startDate}
                      onChange={(e) => setNewEducation({ ...newEducation, startDate: e.target.value })}
                    />
                    <input
                      type="date"
                      className="input"
                      value={newEducation.endDate}
                      onChange={(e) => setNewEducation({ ...newEducation, endDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowEducationForm(false)} className="btn btn-secondary text-sm py-1.5">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary text-sm py-1.5">
                    Add
                  </button>
                </div>
              </form>
            )}

            {(editing ? formData.education : profile?.education || []).length === 0 ? (
              <p className="text-secondary-400 dark:text-secondary-500 text-sm">No education added yet</p>
            ) : (
              <div className="space-y-3">
                {(editing ? formData.education : profile?.education || []).map((edu, index) => (
                  <div key={index} className="p-4 rounded-xl surface-muted flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-secondary-900 dark:text-white">{edu.school}</p>
                      <p className="text-sm text-secondary-600 dark:text-secondary-300">
                        {edu.degree}
                        {edu.field ? ` in ${edu.field}` : ''}
                      </p>
                      {edu.startDate && (
                        <p className="text-xs text-secondary-400 dark:text-secondary-500 mt-1">
                          {new Date(edu.startDate).toLocaleDateString()} -{' '}
                          {edu.endDate ? new Date(edu.endDate).toLocaleDateString() : 'Present'}
                        </p>
                      )}
                    </div>
                    {editing && (
                      <button type="button" onClick={() => removeEducation(index)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {editing && (
            <div className="pt-6 border-t border-secondary-200 dark:border-secondary-800 flex justify-end gap-3">
              <button onClick={() => setEditing(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* User Projects Showcase & Developer Activity */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 bg-secondary-100 dark:bg-secondary-800 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveSection('overview')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeSection === 'overview'
                  ? 'bg-white dark:bg-secondary-900 text-secondary-900 dark:text-white shadow-soft'
                  : 'text-secondary-600 dark:text-secondary-300'
              }`}
            >
              Projects ({profile.projects?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('activity')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeSection === 'activity'
                  ? 'bg-white dark:bg-secondary-900 text-secondary-900 dark:text-white shadow-soft'
                  : 'text-secondary-600 dark:text-secondary-300'
              }`}
            >
              Activity ({profile.recentActivity?.length || 0})
            </button>
          </div>
          {isOwnProfile && (
            <Link to="/projects" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline">
              Manage Projects
            </Link>
          )}
        </div>

        {activeSection === 'overview' ? (
          (profile.projects || []).length === 0 ? (
            <p className="text-secondary-400 dark:text-secondary-500 text-sm">No projects yet</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.projects.map((proj) => (
                <Link
                  key={proj._id}
                  to={`/projects/${proj._id}`}
                  className="p-4 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-secondary-900 dark:text-white">{proj.title}</span>
                    <span className="badge badge-accent">{proj.category}</span>
                  </div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-300 line-clamp-2">{proj.description}</p>
                </Link>
              ))}
            </div>
          )
        ) : (profile.recentActivity || []).length === 0 ? (
          <p className="text-secondary-400 dark:text-secondary-500 text-sm">No recent activity recorded yet</p>
        ) : (
          <div className="space-y-3">
            {profile.recentActivity.map((act, idx) => (
              <Link
                key={idx}
                to={act.targetPath || '#'}
                className="block p-3.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-400">
                    {act.title}
                  </span>
                  <span className="text-xs text-secondary-400 dark:text-secondary-500">
                    {new Date(act.date).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-secondary-800 dark:text-secondary-200 mt-1">{act.description}</p>
                {act.meta && (
                  <span className="inline-block text-[11px] text-secondary-500 dark:text-secondary-400 mt-1">
                    {act.meta}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* GitHub Repositories Integration */}
      {(githubLoading || githubData) && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Github className="w-5 h-5 text-secondary-900 dark:text-white" />
              <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                GitHub Activity {githubData?.login ? `(@${githubData.login})` : ''}
              </h3>
            </div>
            {githubData && (
              <div className="flex items-center gap-3 text-xs text-secondary-500 dark:text-secondary-400">
                <span>{githubData.publicRepos} repos</span>
                <span>•</span>
                <span>{githubData.followers} followers</span>
                <a
                  href={githubData.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
                >
                  Open GitHub
                </a>
              </div>
            )}
          </div>

          {githubLoading ? (
            <p className="text-sm text-secondary-400">Loading GitHub repositories...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(githubData?.repos || []).map((repo) => (
                <a
                  key={repo.id}
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl surface-muted hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-secondary-900 dark:text-white truncate">
                      {repo.name}
                    </span>
                    {repo.language && <span className="badge badge-primary text-[11px]">{repo.language}</span>}
                  </div>
                  {repo.description && (
                    <p className="text-xs text-secondary-600 dark:text-secondary-300 line-clamp-2 mt-1">
                      {repo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-secondary-500 dark:text-secondary-400 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" /> {repo.stargazersCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" /> {repo.forksCount}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 text-center">
          <div className="w-11 h-11 bg-primary-50 dark:bg-primary-950/60 rounded-xl flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <p className="text-sm text-secondary-500 dark:text-secondary-400">Member Since</p>
          <p className="text-lg font-semibold text-secondary-900 dark:text-white mt-1">{memberSince}</p>
        </div>
        <div className="card p-6 text-center">
          <div className="w-11 h-11 bg-accent-50 dark:bg-accent-950/60 rounded-xl flex items-center justify-center mx-auto mb-3">
            <Briefcase className="w-5 h-5 text-accent-600 dark:text-accent-400" />
          </div>
          <p className="text-sm text-secondary-500 dark:text-secondary-400">Profile Views</p>
          <p className="text-lg font-semibold text-secondary-900 dark:text-white mt-1">{profile?.profileViews || 0}</p>
        </div>
        <div className="card p-6 text-center">
          <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-sm text-secondary-500 dark:text-secondary-400">Profile Completion</p>
          <p className="text-lg font-semibold text-secondary-900 dark:text-white mt-1">{calculateCompletion()}%</p>
        </div>
      </div>

      {/* Developer Short Videos */}
      <ShortVideosStrip authorId={profile?.user?._id} title="Developer Short Videos" />

      {/* Blocked Users Modal */}
      <Modal
        open={showBlockedModal}
        onClose={() => setShowBlockedModal(false)}
        title="Blocked Developers"
        icon={Ban}
      >
        {blockedUsers.length === 0 ? (
          <p className="text-sm text-secondary-500 dark:text-secondary-400 text-center py-6">
            You haven&apos;t blocked any users.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {blockedUsers.map((u) => (
              <div key={u._id} className="p-3 rounded-xl surface-muted flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Avatar src={u.profile?.avatar} name={u.profile?.fullName || u.username} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-secondary-900 dark:text-white">
                      {u.profile?.fullName || u.username}
                    </p>
                    <p className="text-xs text-secondary-500 dark:text-secondary-400">@{u.username}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblockFromList(u._id)}
                  className="btn btn-secondary text-xs py-1.5 px-3"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Change Password Modal */}
      <Modal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Change Password"
        icon={Lock}
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <input
            type="password"
            required
            placeholder="Current password"
            className="input"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New password (min 6 characters)"
            className="input"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPasswordModal(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Update Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Profile;
