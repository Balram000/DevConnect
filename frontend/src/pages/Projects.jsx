import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { uploadSingleFile, getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { CardGridSkeleton, EmptyState, Modal, ShortVideosStrip } from '../components/ui';
import {
  Plus,
  Users,
  Sparkles,
  X,
  Briefcase,
  Search,
  Github,
  ExternalLink,
  Check,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Bookmark,
} from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'Web Development',
  'Mobile App',
  'AI/ML',
  'Data Science',
  'DevOps',
  'Security',
  'Other',
];

const Projects = () => {
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'saved' | 'requests'
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, currentPage: 1 });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    status: 'open',
    requiredSkills: '',
    githubUrl: '',
    liveDemoUrl: '',
    images: [],
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef(null);

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowCreateModal(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9 };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (activeTab === 'saved') params.bookmarked = 'true';

      const response = await api.get('/projects', { params });
      const payload = response.data.data;
      setProjects(payload.data || payload.results || []);
      if (payload.pagination) setPagination(payload.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter, activeTab]);

  const fetchCollaborationRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/collaborations');
      setRequests(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load collaboration requests'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'browse' || activeTab === 'saved') {
      fetchProjects();
    } else {
      fetchCollaborationRequests();
    }
  }, [activeTab, fetchProjects, fetchCollaborationRequests]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await uploadSingleFile(file);
      setFormData((prev) => ({ ...prev, images: [...prev.images, uploaded.url] }));
      toast.success('Project image uploaded');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload image'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const skillsArray = formData.requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await api.post('/projects', {
        ...formData,
        requiredSkills: skillsArray,
      });
      toast.success('Project created successfully');
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        category: 'Web Development',
        status: 'open',
        requiredSkills: '',
        githubUrl: '',
        liveDemoUrl: '',
        images: [],
      });
      fetchProjects();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create project'));
    }
  };

  const handleToggleBookmark = async (projectId) => {
    try {
      const res = await api.post(`/projects/${projectId}/bookmark`);
      const { bookmarks, bookmarked } = res.data.data;
      if (activeTab === 'saved' && !bookmarked) {
        setProjects((prev) => prev.filter((p) => p._id !== projectId));
      } else {
        setProjects((prev) => prev.map((p) => (p._id === projectId ? { ...p, bookmarks } : p)));
      }
      toast.success(res.data.message);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save project'));
    }
  };

  const handleRequestAction = async (requestId, action) => {
    try {
      await api.put(`/collaborations/${requestId}/${action}`);
      toast.success(`Request ${action}ed`);
      fetchCollaborationRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Action failed'));
    }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">Projects</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">Discover, launch, and collaborate on software projects</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white dark:bg-secondary-900 p-1 rounded-xl border border-secondary-200 dark:border-secondary-800">
            {[
              { id: 'browse', label: 'Browse' },
              { id: 'saved', label: 'Saved' },
              { id: 'requests', label: 'Collaborations' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create Project
          </button>
        </div>
      </div>

      {activeTab === 'browse' || activeTab === 'saved' ? (
        <>
          {/* Search & Filters */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              fetchProjects();
            }}
            className="card p-4 flex flex-col md:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search projects by title, description, or skills..."
                className="input pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input md:w-48"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              className="input md:w-40"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <button type="submit" className="btn btn-secondary">
              Search
            </button>
          </form>

          {loading ? (
            <CardGridSkeleton count={6} />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => {
                  const isSaved = project.bookmarks?.some((b) => (b._id || b) === currentUserId);
                  return (
                    <div
                      key={project._id}
                      className="card p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <div>
                        {project.images?.[0] && (
                          <img
                            src={project.images[0]}
                            alt={project.title}
                            loading="lazy"
                            className="w-full h-36 object-cover rounded-xl mb-4 border border-secondary-100 dark:border-secondary-800"
                          />
                        )}
                        <div className="flex items-start justify-between mb-4">
                          <div className="w-10 h-10 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center">
                            <Briefcase className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            <span className="badge badge-accent">{project.category}</span>
                            <span
                              className={`badge ${
                                project.status === 'open'
                                  ? 'badge-success'
                                  : project.status === 'in-progress'
                                  ? 'badge-warning'
                                  : 'badge-primary'
                              }`}
                            >
                              {project.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleBookmark(project._id)}
                              className={`p-1 rounded-lg transition-colors ${
                                isSaved
                                  ? 'text-primary-600 dark:text-primary-400'
                                  : 'text-secondary-400 hover:text-primary-600'
                              }`}
                              title={isSaved ? 'Remove from saved' : 'Save project'}
                              aria-label={isSaved ? 'Remove from saved' : 'Save project'}
                            >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>

                        <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-1">{project.title}</h3>
                        <p className="text-xs text-secondary-500 dark:text-secondary-400 mb-3">by @{project.owner?.username}</p>
                        <p className="text-secondary-600 dark:text-secondary-300 text-sm leading-relaxed line-clamp-3 mb-4">
                          {project.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {project.requiredSkills?.map((skill, index) => (
                            <span key={index} className="badge badge-primary text-xs">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-secondary-100 dark:border-secondary-800">
                        <div className="flex items-center gap-3 text-secondary-500 dark:text-secondary-400 text-sm">
                          <span className="flex items-center">
                            <Users className="w-4 h-4 mr-1.5" />
                            {project.members?.length || 0}
                          </span>
                          {project.githubUrl && (
                            <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="hover:text-secondary-900 dark:hover:text-white">
                              <Github className="w-4 h-4" />
                            </a>
                          )}
                          {project.liveDemoUrl && (
                            <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary-600 dark:hover:text-primary-400">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                        <Link to={`/projects/${project._id}`} className="btn btn-secondary text-sm py-2 px-4">
                          View Details
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {projects.length === 0 && (
                <EmptyState
                  icon={Briefcase}
                  title={activeTab === 'saved' ? 'No saved projects yet' : 'No projects found'}
                  description={
                    activeTab === 'saved'
                      ? 'Bookmark interesting projects to revisit them here.'
                      : 'Create a project and invite developers to collaborate!'
                  }
                  action={
                    activeTab === 'browse' && (
                      <button
                        onClick={() => setShowCreateModal(true)}
                        className="btn btn-primary inline-flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Create Project
                      </button>
                    )
                  }
                />
              )}

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3">
                  <button
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn btn-secondary p-2"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-secondary-600 dark:text-secondary-400">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn btn-secondary p-2"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <div className="card p-6 space-y-4">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">Collaborations & Invitations</h2>
          {loading ? (
            <p className="text-secondary-500 dark:text-secondary-400">Loading...</p>
          ) : requests.length === 0 ? (
            <p className="text-secondary-500 dark:text-secondary-400 py-8 text-center">No collaboration requests or invitations yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => {
                const isInvitation = req.type === 'invitation';
                const isProjectOwner = req.project?.owner === currentUserId;
                const isInvitedUser = req.requester?._id === currentUserId;
                const canRespond =
                  req.status === 'pending' &&
                  ((isInvitation && isInvitedUser) || (!isInvitation && isProjectOwner));

                return (
                  <div key={req._id} className="p-4 rounded-xl surface-muted flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link to={`/projects/${req.project?._id}`} className="font-semibold text-secondary-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400">
                          {req.project?.title}
                        </Link>
                        <span className={`badge ${isInvitation ? 'badge-accent' : 'badge-primary'}`}>
                          {isInvitation ? 'Invitation' : 'Join Request'}
                        </span>
                      </div>
                      <p className="text-sm text-secondary-600 dark:text-secondary-300 mt-1">
                        {isInvitation ? (
                          <>
                            Invited <span className="font-medium">@{req.requester?.username}</span>
                            {req.invitedBy?.username ? ` by @${req.invitedBy.username}` : ''} as{' '}
                            <span className="badge badge-primary ml-1">{req.role}</span>
                          </>
                        ) : (
                          <>
                            Requested by <span className="font-medium">@{req.requester?.username}</span> as{' '}
                            <span className="badge badge-primary ml-1">{req.role}</span>
                          </>
                        )}
                      </p>
                      {req.message && <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-1">&ldquo;{req.message}&rdquo;</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`badge ${
                          req.status === 'accepted'
                            ? 'badge-success'
                            : req.status === 'rejected'
                            ? 'badge-danger'
                            : 'badge-warning'
                        }`}
                      >
                        {req.status}
                      </span>
                      {canRespond && (
                        <>
                          <button
                            onClick={() => handleRequestAction(req._id, 'accept')}
                            className="p-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-200"
                            title="Accept"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleRequestAction(req._id, 'reject')}
                            className="p-2 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200"
                            title="Reject"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Short Video Demos Strip */}
      <ShortVideosStrip section="projects" title="Project Demo Reels" />

      {/* Create Project Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Project"
        icon={Sparkles}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input"
              placeholder="Enter project title"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Description *</label>
            <textarea
              required
              minLength={10}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input resize-none"
              rows={3}
              placeholder="Describe your project goals, architecture, and what collaborators you need..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="input"
              >
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Required Skills</label>
            <input
              type="text"
              value={formData.requiredSkills}
              onChange={(e) => setFormData({ ...formData, requiredSkills: e.target.value })}
              className="input"
              placeholder="React, Node.js, MongoDB (comma-separated)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">GitHub URL</label>
              <input
                type="url"
                value={formData.githubUrl}
                onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                className="input"
                placeholder="https://github.com/..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-secondary-700 dark:text-secondary-300 mb-1">Live Demo URL</label>
              <input
                type="url"
                value={formData.liveDemoUrl}
                onChange={(e) => setFormData({ ...formData, liveDemoUrl: e.target.value })}
                className="input"
                placeholder="https://demo.app"
              />
            </div>
          </div>

          <div>
            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={uploadingImage}
              className="btn btn-secondary text-sm flex items-center gap-2"
            >
              <ImageIcon className="w-4 h-4" />
              {uploadingImage ? 'Uploading...' : 'Upload Project Image'}
            </button>
            {formData.images.length > 0 && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">{formData.images.length} image(s) attached</p>
            )}
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Projects;
