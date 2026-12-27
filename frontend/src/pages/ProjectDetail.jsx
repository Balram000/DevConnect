import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Avatar, DetailSkeleton, EmptyState, Modal } from '../components/ui';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Github,
  ExternalLink,
  Users,
  Edit,
  Trash2,
  UserPlus,
  Check,
  X,
  Clock,
  Flag,
  Bookmark,
  CheckSquare,
  Milestone,
  Plus,
  Send,
} from 'lucide-react';

const CATEGORIES = [
  'Web Development',
  'Mobile App',
  'AI/ML',
  'Data Science',
  'DevOps',
  'Security',
  'Other',
];

const PRIORITY_BADGE = {
  low: 'badge-primary',
  medium: 'badge-accent',
  high: 'badge-warning',
  urgent: 'badge-danger',
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [joinRole, setJoinRole] = useState('Contributor');
  const [showJoinModal, setShowJoinModal] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteCandidates, setInviteCandidates] = useState([]);
  const [inviteUserId, setInviteUserId] = useState('');
  const [inviteRole, setInviteRole] = useState('Contributor');
  const [inviteMessage, setInviteMessage] = useState('');

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    assignee: '',
    dueDate: '',
  });

  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState({
    title: '',
    description: '',
    dueDate: '',
  });

  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    status: 'open',
    requiredSkills: '',
    githubUrl: '',
    liveDemoUrl: '',
  });

  const fetchProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${id}`);
      const data = res.data.data;
      setProject(data);
      setEditForm({
        title: data.title || '',
        description: data.description || '',
        category: data.category || 'Web Development',
        status: data.status || 'open',
        requiredSkills: (data.requiredSkills || []).join(', '),
        githubUrl: data.githubUrl || '',
        liveDemoUrl: data.liveDemoUrl || '',
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load project'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/projects/${id}`, {
        ...editForm,
        requiredSkills: editForm.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Project updated');
      setEditing(false);
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update project'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project'));
    }
  };

  const handleToggleBookmark = async () => {
    try {
      const res = await api.post(`/projects/${id}/bookmark`);
      setProject((prev) => ({ ...prev, bookmarks: res.data.data.bookmarks }));
      toast.success(res.data.message);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save project'));
    }
  };

  const handleRequestJoin = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/collaborations/${id}/request`, {
        message: joinMessage,
        role: joinRole,
      });
      toast.success('Collaboration request sent!');
      setShowJoinModal(false);
      setJoinMessage('');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send request'));
    }
  };

  const openInviteModal = async () => {
    setShowInviteModal(true);
    try {
      const res = await api.get('/users?limit=25');
      const memberIds = new Set((project?.members || []).map((m) => m._id));
      setInviteCandidates((res.data.data.data || []).filter((u) => !memberIds.has(u._id)));
    } catch {
      setInviteCandidates([]);
    }
  };

  const handleSearchInviteUsers = async (query) => {
    setInviteSearch(query);
    try {
      const res = query.trim()
        ? await api.get('/users/search', { params: { q: query } })
        : await api.get('/users?limit=25');
      const list = query.trim() ? res.data.data.users : res.data.data.data;
      const memberIds = new Set((project?.members || []).map((m) => m._id));
      setInviteCandidates((list || []).filter((u) => !memberIds.has(u._id)));
    } catch {
      // ignore
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteUserId) {
      toast.error('Please select a developer to invite');
      return;
    }
    try {
      await api.post(`/collaborations/${id}/invite`, {
        userId: inviteUserId,
        role: inviteRole,
        message: inviteMessage,
      });
      toast.success('Invitation sent!');
      setShowInviteModal(false);
      setInviteUserId('');
      setInviteMessage('');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send invitation'));
    }
  };

  const handleCollaborationAction = async (requestId, action) => {
    try {
      await api.put(`/collaborations/${requestId}/${action}`);
      toast.success(`Request ${action}ed`);
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Action failed'));
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await api.delete(`/projects/${id}/members/${memberId}`);
      toast.success('Member removed');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove member'));
    }
  };

  const handleRoleChange = async (memberId, role) => {
    try {
      await api.put(`/projects/${id}/members/${memberId}/role`, { role });
      toast.success('Role updated');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update role'));
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/tasks`, taskForm);
      toast.success('Task added');
      setTaskForm({ title: '', description: '', priority: 'medium', assignee: '', dueDate: '' });
      setShowTaskForm(false);
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to add task'));
    }
  };

  const handleTaskStatusChange = async (taskId, status) => {
    try {
      await api.put(`/projects/${id}/tasks/${taskId}`, { status });
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update task'));
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
      toast.success('Task deleted');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete task'));
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/milestones`, milestoneForm);
      toast.success('Milestone added');
      setMilestoneForm({ title: '', description: '', dueDate: '' });
      setShowMilestoneForm(false);
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to add milestone'));
    }
  };

  const handleMilestoneStatusChange = async (milestoneId, status) => {
    try {
      await api.put(`/projects/${id}/milestones/${milestoneId}`, { status });
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update milestone'));
    }
  };

  const handleDeleteMilestone = async (milestoneId) => {
    try {
      await api.delete(`/projects/${id}/milestones/${milestoneId}`);
      toast.success('Milestone deleted');
      fetchProject();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete milestone'));
    }
  };

  const handleReportProject = async () => {
    const reason = window.prompt('Reason for reporting this project:');
    if (!reason || !reason.trim()) return;
    try {
      await api.post('/reports', { reportedProject: id, reason });
      toast.success('Report submitted');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit report'));
    }
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!project) {
    return (
      <EmptyState
        icon={Users}
        title="Project not found"
        description="This project may have been deleted or moved."
        action={
          <Link to="/projects" className="btn btn-primary">
            Back to Projects
          </Link>
        }
      />
    );
  }

  const isOwner = project.owner?._id === currentUserId;
  const isMember = isOwner || project.members?.some((m) => m._id === currentUserId);
  const isBookmarked = project.bookmarks?.some((b) => (b._id || b) === currentUserId);
  const roleMap = new Map((project.memberRoles || []).map((mr) => [mr.user, mr.role]));

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-secondary-600 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400">
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>

      <div className="card p-6 sm:p-8 space-y-6">
        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-4">
            <h2 className="text-2xl font-bold text-secondary-900 dark:text-white">Edit Project</h2>
            <input
              type="text"
              required
              className="input"
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            />
            <textarea
              required
              rows={4}
              className="input"
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-4">
              <select
                className="input"
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                className="input"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              >
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <input
              type="text"
              className="input"
              placeholder="Skills (comma-separated)"
              value={editForm.requiredSkills}
              onChange={(e) => setEditForm({ ...editForm, requiredSkills: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="url"
                className="input"
                placeholder="GitHub URL"
                value={editForm.githubUrl}
                onChange={(e) => setEditForm({ ...editForm, githubUrl: e.target.value })}
              />
              <input
                type="url"
                className="input"
                placeholder="Live Demo URL"
                value={editForm.liveDemoUrl}
                onChange={(e) => setEditForm({ ...editForm, liveDemoUrl: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="badge badge-accent">{project.category}</span>
                  <span className="badge badge-success">{project.status}</span>
                </div>
                <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">{project.title}</h1>
                <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
                  Created by{' '}
                  <Link to={`/profile/${project.owner?._id}`} className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
                    @{project.owner?.username}
                  </Link>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  className={`btn btn-secondary flex items-center gap-1.5 ${
                    isBookmarked ? 'text-primary-600 dark:text-primary-400' : ''
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  {isBookmarked ? 'Saved' : 'Save'}
                </button>
                {isOwner ? (
                  <>
                    <button onClick={openInviteModal} className="btn btn-primary flex items-center gap-2">
                      <Send className="w-4 h-4" />
                      Invite
                    </button>
                    <button onClick={() => setEditing(true)} className="btn btn-secondary flex items-center gap-2">
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                    <button onClick={handleDelete} className="btn btn-secondary text-red-600 dark:text-red-400 flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </>
                ) : (
                  <>
                    {!isMember && !project.myCollaborationRequest && (
                      <button onClick={() => setShowJoinModal(true)} className="btn btn-primary flex items-center gap-2">
                        <UserPlus className="w-4 h-4" />
                        Request to Join
                      </button>
                    )}
                    {project.myCollaborationRequest?.status === 'pending' && (
                      <span className="badge badge-warning py-2 px-4">
                        {project.myCollaborationRequest.type === 'invitation' ? 'Invitation Pending' : 'Join Request Pending'}
                      </span>
                    )}
                    <button onClick={handleReportProject} className="btn btn-ghost text-red-600 dark:text-red-400" title="Report Project">
                      <Flag className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {project.images?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.images.map((img, i) => (
                  <img key={i} src={img} alt="Project" loading="lazy" className="rounded-xl max-h-64 w-full object-cover border border-secondary-200 dark:border-secondary-800" />
                ))}
              </div>
            )}

            <p className="text-secondary-700 dark:text-secondary-300 leading-relaxed whitespace-pre-wrap">{project.description}</p>

            <div className="flex flex-wrap gap-2">
              {project.requiredSkills?.map((skill, idx) => (
                <span key={idx} className="badge badge-primary">{skill}</span>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-sm flex items-center gap-2">
                  <Github className="w-4 h-4" />
                  Repository
                </a>
              )}
              {project.liveDemoUrl && (
                <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary text-sm flex items-center gap-2">
                  <ExternalLink className="w-4 h-4" />
                  Live Demo
                </a>
              )}
            </div>
          </>
        )}
      </div>

      {/* Tasks & Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              Tasks ({project.tasks?.length || 0})
            </h2>
            {isMember && (
              <button
                type="button"
                onClick={() => setShowTaskForm((p) => !p)}
                className="btn btn-secondary text-xs py-1.5 px-3 gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            )}
          </div>

          {showTaskForm && isMember && (
            <form onSubmit={handleAddTask} className="p-4 rounded-xl surface-muted space-y-3">
              <input
                type="text"
                required
                minLength={2}
                placeholder="Task title *"
                className="input text-sm"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              />
              <textarea
                rows={2}
                placeholder="Description (optional)"
                className="input text-sm"
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  className="input text-xs"
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="urgent">Urgent</option>
                </select>
                <select
                  className="input text-xs"
                  value={taskForm.assignee}
                  onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {project.members?.map((m) => (
                    <option key={m._id} value={m._id}>
                      @{m.username}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  className="input text-xs"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowTaskForm(false)} className="btn btn-secondary text-xs py-1.5">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary text-xs py-1.5">
                  Create Task
                </button>
              </div>
            </form>
          )}

          {(project.tasks || []).length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500">No tasks created yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {project.tasks.map((task) => (
                <div key={task._id} className="p-3 rounded-xl surface-muted space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`text-sm font-semibold ${task.status === 'done' ? 'line-through text-secondary-400' : 'text-secondary-900 dark:text-white'}`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-0.5">{task.description}</p>
                      )}
                    </div>
                    <span className={`badge ${PRIORITY_BADGE[task.priority] || 'badge-primary'} text-[10px] uppercase`}>
                      {task.priority}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-secondary-500 dark:text-secondary-400 flex items-center gap-2">
                      {task.assignee?.username && <span>@{task.assignee.username}</span>}
                      {task.dueDate && <span>Due {new Date(task.dueDate).toLocaleDateString()}</span>}
                    </div>
                    {isMember ? (
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Task status"
                          className="input py-1 px-2 text-xs w-auto"
                          value={task.status}
                          onChange={(e) => handleTaskStatusChange(task._id, e.target.value)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in-progress">In Progress</option>
                          <option value="review">Review</option>
                          <option value="done">Done</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task._id)}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                          title="Delete task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="badge badge-primary capitalize">{task.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Milestones */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
              <Milestone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Milestones ({project.milestones?.length || 0})
            </h2>
            {isMember && (
              <button
                type="button"
                onClick={() => setShowMilestoneForm((p) => !p)}
                className="btn btn-secondary text-xs py-1.5 px-3 gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Milestone
              </button>
            )}
          </div>

          {showMilestoneForm && isMember && (
            <form onSubmit={handleAddMilestone} className="p-4 rounded-xl surface-muted space-y-3">
              <input
                type="text"
                required
                minLength={2}
                placeholder="Milestone title *"
                className="input text-sm"
                value={milestoneForm.title}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
              />
              <textarea
                rows={2}
                placeholder="Deliverables / summary"
                className="input text-sm"
                value={milestoneForm.description}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
              />
              <input
                type="date"
                className="input text-sm"
                value={milestoneForm.dueDate}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, dueDate: e.target.value })}
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowMilestoneForm(false)} className="btn btn-secondary text-xs py-1.5">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary text-xs py-1.5">
                  Save Milestone
                </button>
              </div>
            </form>
          )}

          {(project.milestones || []).length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500">No milestones added yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {project.milestones.map((ms) => (
                <div key={ms._id} className="p-3 rounded-xl surface-muted space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-secondary-900 dark:text-white">{ms.title}</p>
                      {ms.description && (
                        <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-0.5">{ms.description}</p>
                      )}
                      {ms.dueDate && (
                        <p className="text-[11px] text-secondary-400 dark:text-secondary-500 mt-1">
                          Target: {new Date(ms.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    {isMember ? (
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Milestone status"
                          className="input py-1 px-2 text-xs w-auto"
                          value={ms.status}
                          onChange={(e) => handleMilestoneStatusChange(ms._id, e.target.value)}
                        >
                          <option value="planned">Planned</option>
                          <option value="in-progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteMilestone(ms._id)}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                          title="Delete milestone"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className={`badge ${ms.status === 'completed' ? 'badge-success' : 'badge-warning'} capitalize`}>
                        {ms.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team Members & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            Team Members ({project.members?.length || 0})
          </h2>
          <div className="space-y-3">
            {project.members?.map((member) => {
              const memberRole = member._id === project.owner?._id ? 'Owner' : roleMap.get(member._id) || 'Contributor';
              return (
                <div key={member._id} className="flex items-center justify-between p-3 rounded-xl surface-muted">
                  <Link to={`/profile/${member._id}`} className="flex items-center gap-3">
                    <Avatar src={member.profile?.avatar} name={member.username} size="sm" />
                    <div>
                      <p className="font-medium text-secondary-900 dark:text-white">@{member.username}</p>
                      <p className="text-xs text-primary-600 dark:text-primary-400">{memberRole}</p>
                    </div>
                  </Link>
                  {isOwner && member._id !== project.owner?._id && (
                    <div className="flex items-center gap-2">
                      <select
                        className="input py-1 px-2 text-xs w-28"
                        value={memberRole}
                        onChange={(e) => handleRoleChange(member._id, e.target.value)}
                      >
                        <option value="Contributor">Contributor</option>
                        <option value="Frontend">Frontend</option>
                        <option value="Backend">Backend</option>
                        <option value="Designer">Designer</option>
                        <option value="Maintainer">Maintainer</option>
                      </select>
                      <button
                        onClick={() => handleRemoveMember(member._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                        title="Remove member"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Owner Pending Requests or Activity */}
        <div className="card p-6 space-y-4">
          {isOwner && (
            <>
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Pending Requests & Invites ({project.pendingRequests?.length || 0})
              </h2>
              {(project.pendingRequests || []).length === 0 ? (
                <p className="text-sm text-secondary-400 dark:text-secondary-500">No pending requests</p>
              ) : (
                <div className="space-y-3">
                  {project.pendingRequests.map((req) => (
                    <div key={req._id} className="p-3 rounded-xl surface-muted flex items-center justify-between">
                      <div>
                        <p className="font-medium text-secondary-900 dark:text-white">
                          @{req.requester?.username}{' '}
                          <span className="badge badge-primary text-[10px] ml-1">
                            {req.type === 'invitation' ? 'Invited' : 'Join Request'}
                          </span>
                        </p>
                        <p className="text-xs text-secondary-500 dark:text-secondary-400">Role: {req.role}</p>
                        {req.message && <p className="text-xs text-secondary-600 dark:text-secondary-300 mt-1">&ldquo;{req.message}&rdquo;</p>}
                      </div>
                      {req.type !== 'invitation' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleCollaborationAction(req._id, 'accept')}
                            className="p-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-200"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleCollaborationAction(req._id, 'reject')}
                            className="p-2 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white flex items-center gap-2 pt-2">
            <Clock className="w-5 h-5 text-accent-600 dark:text-accent-400" />
            Project Activity
          </h2>
          {(project.activity || []).length === 0 ? (
            <p className="text-sm text-secondary-400 dark:text-secondary-500">No activity recorded yet</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...project.activity].reverse().map((act, idx) => (
                <div key={idx} className="text-sm p-2.5 rounded-lg surface-muted">
                  <span className="font-medium text-secondary-900 dark:text-white">@{act.user?.username || 'Member'}</span>{' '}
                  <span className="text-secondary-600 dark:text-secondary-300">{act.action}</span>
                  <span className="block text-xs text-secondary-400 dark:text-secondary-500 mt-0.5">
                    {new Date(act.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Request to Join Modal */}
      <Modal
        open={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        title="Request to Join Project"
        icon={UserPlus}
      >
        <form onSubmit={handleRequestJoin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Desired Role</label>
            <select className="input" value={joinRole} onChange={(e) => setJoinRole(e.target.value)}>
              <option value="Contributor">Contributor</option>
              <option value="Frontend">Frontend Developer</option>
              <option value="Backend">Backend Developer</option>
              <option value="Full Stack">Full Stack Developer</option>
              <option value="Designer">UI/UX Designer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Message</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Share how you can contribute to this project..."
              value={joinMessage}
              onChange={(e) => setJoinMessage(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Send Request
            </button>
          </div>
        </form>
      </Modal>

      {/* Invite Collaborator Modal */}
      <Modal
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite Collaborator"
        icon={Send}
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <input
            type="text"
            placeholder="Search developer by name or @username..."
            className="input"
            value={inviteSearch}
            onChange={(e) => handleSearchInviteUsers(e.target.value)}
          />

          <div className="max-h-44 overflow-y-auto space-y-1.5 border border-secondary-200 dark:border-secondary-800 rounded-xl p-2">
            {inviteCandidates.length === 0 ? (
              <p className="text-xs text-secondary-400 text-center py-4">No eligible developers found</p>
            ) : (
              inviteCandidates.map((u) => (
                <button
                  key={u._id}
                  type="button"
                  onClick={() => setInviteUserId(u._id)}
                  className={`w-full text-left p-2 rounded-lg flex items-center justify-between text-sm ${
                    inviteUserId === u._id
                      ? 'bg-primary-50 dark:bg-primary-950/40 border border-primary-300 dark:border-primary-700'
                      : 'hover:bg-secondary-50 dark:hover:bg-secondary-800'
                  }`}
                >
                  <span className="font-medium text-secondary-900 dark:text-white">
                    {u.profile?.fullName || u.username} <span className="text-xs text-secondary-500">@{u.username}</span>
                  </span>
                  {inviteUserId === u._id && <span className="badge badge-primary">Selected</span>}
                </button>
              ))
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Role</label>
            <select className="input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
              <option value="Contributor">Contributor</option>
              <option value="Frontend">Frontend</option>
              <option value="Backend">Backend</option>
              <option value="Designer">Designer</option>
              <option value="Maintainer">Maintainer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Message (optional)</label>
            <textarea
              rows={2}
              className="input"
              placeholder="Tell them why they'd be a great fit..."
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowInviteModal(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Send Invitation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProjectDetail;
