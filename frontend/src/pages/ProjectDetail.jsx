import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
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
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    status: 'open',
    requiredSkills: '',
    githubUrl: '',
    liveDemoUrl: '',
  });

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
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
  };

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
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="card p-12 text-center">
        <h2 className="text-xl font-semibold text-secondary-900">Project not found</h2>
        <Link to="/projects" className="btn btn-primary mt-4 inline-block">
          Back to Projects
        </Link>
      </div>
    );
  }

  const isOwner = project.owner?._id === currentUserId;
  const isMember = project.members?.some((m) => m._id === currentUserId);
  const roleMap = new Map((project.memberRoles || []).map((mr) => [mr.user, mr.role]));

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-secondary-600 hover:text-primary-600">
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>

      <div className="card p-8 space-y-6">
        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-4">
            <h2 className="text-2xl font-bold text-secondary-900">Edit Project</h2>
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
            <div className="grid grid-cols-2 gap-4">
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
                <h1 className="text-3xl font-bold text-secondary-900">{project.title}</h1>
                <p className="text-sm text-secondary-500 mt-1">
                  Created by{' '}
                  <Link to={`/profile/${project.owner?._id}`} className="text-primary-600 font-medium hover:underline">
                    @{project.owner?.username}
                  </Link>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {isOwner ? (
                  <>
                    <button onClick={() => setEditing(true)} className="btn btn-secondary flex items-center gap-2">
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                    <button onClick={handleDelete} className="btn btn-secondary text-red-600 flex items-center gap-2">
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
                      <span className="badge badge-warning py-2 px-4">Join Request Pending</span>
                    )}
                    <button onClick={handleReportProject} className="btn btn-ghost text-red-600" title="Report Project">
                      <Flag className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {project.images?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.images.map((img, i) => (
                  <img key={i} src={img} alt="Project" className="rounded-xl max-h-64 w-full object-cover border" />
                ))}
              </div>
            )}

            <p className="text-secondary-700 leading-relaxed whitespace-pre-wrap">{project.description}</p>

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

      {/* Team Members & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-xl font-semibold text-secondary-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary-600" />
            Team Members ({project.members?.length || 0})
          </h2>
          <div className="space-y-3">
            {project.members?.map((member) => {
              const memberRole = member._id === project.owner?._id ? 'Owner' : roleMap.get(member._id) || 'Contributor';
              return (
                <div key={member._id} className="flex items-center justify-between p-3 rounded-xl bg-secondary-50">
                  <Link to={`/profile/${member._id}`} className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center text-white font-semibold">
                      {member.username?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900">@{member.username}</p>
                      <p className="text-xs text-primary-600">{memberRole}</p>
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
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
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
              <h2 className="text-xl font-semibold text-secondary-900">
                Pending Join Requests ({project.pendingRequests?.length || 0})
              </h2>
              {(project.pendingRequests || []).length === 0 ? (
                <p className="text-sm text-secondary-400">No pending requests</p>
              ) : (
                <div className="space-y-3">
                  {project.pendingRequests.map((req) => (
                    <div key={req._id} className="p-3 rounded-xl bg-secondary-50 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-secondary-900">@{req.requester?.username}</p>
                        <p className="text-xs text-secondary-500">Role: {req.role}</p>
                        {req.message && <p className="text-xs text-secondary-600 mt-1">"{req.message}"</p>}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleCollaborationAction(req._id, 'accept')}
                          className="p-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleCollaborationAction(req._id, 'reject')}
                          className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <h2 className="text-xl font-semibold text-secondary-900 flex items-center gap-2 pt-2">
            <Clock className="w-5 h-5 text-accent-600" />
            Project Activity
          </h2>
          {(project.activity || []).length === 0 ? (
            <p className="text-sm text-secondary-400">No activity recorded yet</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...project.activity].reverse().map((act, idx) => (
                <div key={idx} className="text-sm p-2.5 rounded-lg bg-secondary-50">
                  <span className="font-medium text-secondary-900">@{act.user?.username || 'Member'}</span>{' '}
                  <span className="text-secondary-600">{act.action}</span>
                  <span className="block text-xs text-secondary-400 mt-0.5">
                    {new Date(act.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Request to Join Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-glow space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-secondary-900">Request to Join Project</h3>
              <button onClick={() => setShowJoinModal(false)} className="p-2 hover:bg-secondary-100 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRequestJoin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-1">Desired Role</label>
                <select className="input" value={joinRole} onChange={(e) => setJoinRole(e.target.value)}>
                  <option value="Contributor">Contributor</option>
                  <option value="Frontend">Frontend Developer</option>
                  <option value="Backend">Backend Developer</option>
                  <option value="Full Stack">Full Stack Developer</option>
                  <option value="Designer">UI/UX Designer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-1">Message</label>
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
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;
