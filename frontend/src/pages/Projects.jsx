import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { uploadSingleFile, getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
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
  const [activeTab, setActiveTab] = useState('browse');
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

  useEffect(() => {
    if (activeTab === 'browse') {
      fetchProjects();
    } else {
      fetchCollaborationRequests();
    }
  }, [activeTab, page, categoryFilter, statusFilter]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9 };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const response = await api.get('/projects', { params });
      const payload = response.data.data;
      setProjects(payload.data || payload.results || []);
      if (payload.pagination) setPagination(payload.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  };

  const fetchCollaborationRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/collaborations');
      setRequests(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load collaboration requests'));
    } finally {
      setLoading(false);
    }
  };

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
    <div className="space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Projects</h1>
          <p className="text-secondary-500 mt-1">Discover, launch, and collaborate on software projects</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white p-1 rounded-xl border border-secondary-200">
            <button
              onClick={() => setActiveTab('browse')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${
                activeTab === 'browse' ? 'bg-primary-600 text-white' : 'text-secondary-600'
              }`}
            >
              Browse
            </button>
            <button
              onClick={() => setActiveTab('requests')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${
                activeTab === 'requests' ? 'bg-primary-600 text-white' : 'text-secondary-600'
              }`}
            >
              Collaborations
            </button>
          </div>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create Project
          </button>
        </div>
      </div>

      {activeTab === 'browse' ? (
        <>
          {/* Search & Filters */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              fetchProjects();
            }}
            className="card p-4 flex flex-col md:flex-row gap-4"
          >
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Search projects by title, description, or skills..."
                className="input pl-12"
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-2xl skeleton"></div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => (
                  <div
                    key={project._id}
                    className="card p-6 flex flex-col justify-between hover:shadow-medium transition-all duration-300 hover:-translate-y-1"
                  >
                    <div>
                      {project.images?.[0] && (
                        <img
                          src={project.images[0]}
                          alt={project.title}
                          className="w-full h-36 object-cover rounded-xl mb-4 border border-secondary-100"
                        />
                      )}
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-11 h-11 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                          <Briefcase className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex gap-1.5">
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
                        </div>
                      </div>

                      <h3 className="text-xl font-semibold text-secondary-900 mb-1">{project.title}</h3>
                      <p className="text-xs text-secondary-500 mb-3">by @{project.owner?.username}</p>
                      <p className="text-secondary-600 text-sm leading-relaxed line-clamp-3 mb-4">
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

                    <div className="flex items-center justify-between pt-4 border-t border-secondary-100">
                      <div className="flex items-center gap-3 text-secondary-500 text-sm">
                        <span className="flex items-center">
                          <Users className="w-4 h-4 mr-1.5" />
                          {project.members?.length || 0}
                        </span>
                        {project.githubUrl && (
                          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="hover:text-secondary-900">
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {project.liveDemoUrl && (
                          <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary-600">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      <Link to={`/projects/${project._id}`} className="btn btn-secondary text-sm py-2 px-4">
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {projects.length === 0 && (
                <div className="card p-12 text-center">
                  <div className="w-20 h-20 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Briefcase className="w-10 h-10 text-secondary-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-secondary-900 mb-2">No projects found</h3>
                  <p className="text-secondary-500 mb-6">Create a project and invite developers to collaborate!</p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="btn btn-primary inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Create Project
                  </button>
                </div>
              )}

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3">
                  <button
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn btn-secondary p-2"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-secondary-600">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn btn-secondary p-2"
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
          <h2 className="text-xl font-semibold text-secondary-900">Collaboration Requests</h2>
          {loading ? (
            <p className="text-secondary-500">Loading...</p>
          ) : requests.length === 0 ? (
            <p className="text-secondary-500 py-8 text-center">No collaboration requests yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => {
                const isProjectOwner = req.project?.owner === currentUserId;
                return (
                  <div key={req._id} className="p-4 rounded-xl bg-secondary-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-secondary-900">
                        <Link to={`/projects/${req.project?._id}`} className="hover:text-primary-600">
                          {req.project?.title}
                        </Link>
                      </p>
                      <p className="text-sm text-secondary-600">
                        Requested by <span className="font-medium">@{req.requester?.username}</span> as{' '}
                        <span className="badge badge-primary ml-1">{req.role}</span>
                      </p>
                      {req.message && <p className="text-xs text-secondary-500 mt-1">"{req.message}"</p>}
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
                      {isProjectOwner && req.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleRequestAction(req._id, 'accept')}
                            className="p-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200"
                            title="Accept"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleRequestAction(req._id, 'reject')}
                            className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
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

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-full animate-slide-up shadow-glow my-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-secondary-900">Create New Project</h2>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-secondary-100 rounded-xl">
                <X className="w-5 h-5 text-secondary-500" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-secondary-700 mb-1">Title *</label>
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
                <label className="block text-sm font-semibold text-secondary-700 mb-1">Description *</label>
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
                  <label className="block text-sm font-semibold text-secondary-700 mb-1">Category</label>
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
                  <label className="block text-sm font-semibold text-secondary-700 mb-1">Status</label>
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
                <label className="block text-sm font-semibold text-secondary-700 mb-1">Required Skills</label>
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
                  <label className="block text-sm font-semibold text-secondary-700 mb-1">GitHub URL</label>
                  <input
                    type="url"
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    className="input"
                    placeholder="https://github.com/..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-1">Live Demo URL</label>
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
                  <p className="text-xs text-emerald-600 mt-1">{formData.images.length} image(s) attached</p>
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
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
