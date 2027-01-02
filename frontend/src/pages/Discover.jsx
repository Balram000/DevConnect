import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import useDebounce from '../hooks/useDebounce';
import { Avatar, CardGridSkeleton, EmptyState, Modal, ShortVideosStrip } from '../components/ui';
import toast from 'react-hot-toast';
import {
  Search,
  MapPin,
  Users,
  UserPlus,
  Check,
  X,
  UserMinus,
  MessageSquare,
  Briefcase,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  Github,
  Linkedin,
  Globe,
} from 'lucide-react';

const TECH_PRESETS = ['React', 'Node.js', 'TypeScript', 'Python', 'AI/ML', 'Docker', 'MongoDB'];

const Discover = () => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('discover');
  const [developers, setDevelopers] = useState([]);
  const [connections, setConnections] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [previewDev, setPreviewDev] = useState(null);

  const debouncedSearch = useDebounce(search, 350);
  const debouncedSkills = useDebounce(skillsFilter, 350);
  const debouncedLocation = useDebounce(locationFilter, 350);

  const fetchDevelopers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (debouncedSkills.trim()) params.skills = debouncedSkills.trim();
      if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
      if (experienceFilter !== 'all') params.experience = experienceFilter;

      const res = await api.get('/connections/discover', { params });
      setDevelopers(res.data.data.profiles || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load developers'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, debouncedSkills, debouncedLocation, experienceFilter]);

  const fetchConnections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/connections');
      setConnections(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load connections'));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, sentRes] = await Promise.all([
        api.get('/connections/requests?type=received'),
        api.get('/connections/requests?type=sent'),
      ]);
      setReceivedRequests(recRes.data.data || []);
      setSentRequests(sentRes.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load requests'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'discover') {
      fetchDevelopers();
    } else if (activeTab === 'connections') {
      fetchConnections();
    } else {
      fetchRequests();
    }
  }, [activeTab, fetchDevelopers, fetchConnections, fetchRequests]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDevelopers();
  };

  const toggleTechChip = (tech) => {
    const current = skillsFilter
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((s) => s.toLowerCase() === tech.toLowerCase());
    const next = exists
      ? current.filter((s) => s.toLowerCase() !== tech.toLowerCase())
      : [...current, tech];
    setSkillsFilter(next.join(', '));
    setPage(1);
  };

  const handleSendRequest = async (userId) => {
    try {
      await api.post(`/connections/${userId}/request`);
      toast.success('Connection request sent');
      setPreviewDev(null);
      fetchDevelopers();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send request'));
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await api.delete(`/connections/${requestId}/cancel`);
      toast.success('Connection request cancelled');
      setPreviewDev(null);
      if (activeTab === 'discover') fetchDevelopers();
      else fetchRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to cancel request'));
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await api.put(`/connections/${requestId}/accept`);
      toast.success('Connection accepted');
      setPreviewDev(null);
      if (activeTab === 'discover') fetchDevelopers();
      else fetchRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to accept request'));
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await api.put(`/connections/${requestId}/reject`);
      toast.success('Connection rejected');
      fetchRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to reject request'));
    }
  };

  const handleRemoveConnection = async (userId) => {
    try {
      await api.delete(`/connections/${userId}`);
      toast.success('Connection removed');
      setPreviewDev(null);
      if (activeTab === 'discover') fetchDevelopers();
      else fetchConnections();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove connection'));
    }
  };

  const handleMessage = async (userId) => {
    try {
      const res = await api.post('/chat/conversations', { participantIds: [userId], isGroup: false });
      navigate('/chat', { state: { conversationId: res.data.data._id } });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to open chat'));
    }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">Developer Network</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">Discover developers by skills, experience, and location</p>
        </div>
        <div className="flex gap-1.5 bg-white dark:bg-secondary-900 p-1 rounded-xl border border-secondary-200 dark:border-secondary-800">
          {[
            { id: 'discover', label: 'Discover' },
            { id: 'connections', label: 'My Connections' },
            { id: 'requests', label: 'Requests' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters on Discover Tab */}
      {activeTab === 'discover' && (
        <form onSubmit={handleSearchSubmit} className="card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search name or @username..."
                className="input pl-10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <input
              type="text"
              placeholder="Skills / Tech (e.g. React, Node.js)"
              className="input"
              value={skillsFilter}
              onChange={(e) => {
                setSkillsFilter(e.target.value);
                setPage(1);
              }}
            />
            <input
              type="text"
              placeholder="Location..."
              className="input"
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
            />
            <div className="flex gap-2 min-w-0">
              <select
                className="input min-w-0 flex-1"
                value={experienceFilter}
                onChange={(e) => {
                  setExperienceFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Experience</option>
                <option value="experienced">With Work Experience</option>
                <option value="entry">Entry / No Experience Listed</option>
              </select>
              <button type="submit" className="btn btn-primary flex items-center gap-2 whitespace-nowrap shrink-0">
                <Filter className="w-4 h-4" />
                Search
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-secondary-500 dark:text-secondary-400">Technologies:</span>
            {TECH_PRESETS.map((tech) => {
              const active = skillsFilter
                .split(',')
                .map((s) => s.trim().toLowerCase())
                .includes(tech.toLowerCase());
              return (
                <button
                  key={tech}
                  type="button"
                  onClick={() => toggleTechChip(tech)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    active
                      ? 'bg-primary-600 text-white'
                      : 'bg-secondary-100 dark:bg-secondary-800 text-secondary-700 dark:text-secondary-300 hover:bg-secondary-200 dark:hover:bg-secondary-700'
                  }`}
                >
                  {tech}
                </button>
              );
            })}
            {(search || skillsFilter || locationFilter || experienceFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSkillsFilter('');
                  setLocationFilter('');
                  setExperienceFilter('all');
                  setPage(1);
                }}
                className="text-xs text-primary-600 dark:text-primary-400 hover:underline ml-auto"
              >
                Clear filters
              </button>
            )}
          </div>
        </form>
      )}

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : activeTab === 'discover' ? (
        <>
          {developers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No developers found"
              description="Try adjusting your search or skill filters."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {developers.map((dev) => {
                const uid = dev.user?._id;
                return (
                  <div key={dev._id} className="card p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <Link to={`/profile/${uid}`} className="flex items-center gap-3 min-w-0">
                          <Avatar
                            src={dev.avatar}
                            name={dev.fullName || dev.user?.username}
                            online={Boolean(dev.user?.isOnline)}
                            size="md"
                          />
                          <div className="min-w-0">
                            <h3 className="font-semibold text-secondary-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 truncate">
                              {dev.fullName || dev.user?.username}
                            </h3>
                            <p className="text-xs text-primary-600 dark:text-primary-400 truncate">@{dev.user?.username}</p>
                          </div>
                        </Link>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs text-secondary-500 dark:text-secondary-400 flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5" />
                            {dev.projectsCount || 0}
                          </span>
                          {dev.matchPercent > 0 && (
                            <span className="badge badge-success text-[10px]">{dev.matchPercent}% match</span>
                          )}
                        </div>
                      </div>

                      {dev.location && (
                        <p className="text-xs text-secondary-500 dark:text-secondary-400 flex items-center gap-1 mb-2">
                          <MapPin className="w-3.5 h-3.5" />
                          {dev.location}
                        </p>
                      )}

                      <p className="text-sm text-secondary-600 dark:text-secondary-300 line-clamp-2 mb-4">
                        {dev.bio || 'Developer on CodeMandli'}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {(dev.skills || []).slice(0, 5).map((skill, idx) => (
                          <span key={idx} className="badge badge-primary text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-4 border-t border-secondary-100 dark:border-secondary-800">
                      <button
                        type="button"
                        onClick={() => setPreviewDev(dev)}
                        className="btn btn-secondary text-xs py-2 px-2.5"
                        title="Quick preview"
                        aria-label="Preview developer profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <Link to={`/profile/${uid}`} className="btn btn-secondary text-xs py-2 flex-1 text-center">
                        View Profile
                      </Link>
                      {dev.connectionStatus === 'none' && (
                        <button
                          onClick={() => handleSendRequest(uid)}
                          className="btn btn-primary text-xs py-2 flex-1 flex items-center justify-center gap-1"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Connect
                        </button>
                      )}
                      {dev.connectionStatus === 'pending_sent' && (
                        <button
                          onClick={() => handleCancelRequest(dev.connectionId)}
                          className="btn btn-secondary text-xs py-2 flex-1 flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                      {dev.connectionStatus === 'pending_received' && (
                        <button
                          onClick={() => handleAcceptRequest(dev.connectionId)}
                          className="btn btn-primary text-xs py-2 flex-1 flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept
                        </button>
                      )}
                      {dev.connectionStatus === 'connected' && (
                        <button
                          onClick={() => handleMessage(uid)}
                          className="btn btn-accent text-xs py-2 flex-1 flex items-center justify-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Message
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn btn-secondary p-2"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-secondary-600 dark:text-secondary-400">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-secondary p-2"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      ) : activeTab === 'connections' ? (
        connections.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No connections yet"
            description="Explore the Discover tab to connect with developers."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {connections.map((conn) => {
              const myId = currentUser?.id || currentUser?._id;
              const other = conn.requester?._id === myId ? conn.receiver : conn.requester;
              return (
                <div key={conn._id} className="card p-6 flex flex-col justify-between gap-4">
                  <Link to={`/profile/${other?._id}`} className="flex items-center gap-3">
                    <Avatar
                      src={other?.profile?.avatar}
                      name={other?.profile?.fullName || other?.username}
                      online={Boolean(other?.isOnline)}
                      size="md"
                    />
                    <div>
                      <p className="font-semibold text-secondary-900 dark:text-white">
                        {other?.profile?.fullName || other?.username}
                      </p>
                      <p className="text-xs text-primary-600 dark:text-primary-400">@{other?.username}</p>
                    </div>
                  </Link>
                  <div className="flex gap-2 pt-3 border-t border-secondary-100 dark:border-secondary-800">
                    <button onClick={() => handleMessage(other?._id)} className="btn btn-primary text-xs py-2 flex-1 flex items-center justify-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message
                    </button>
                    <button
                      onClick={() => handleRemoveConnection(other?._id)}
                      className="btn btn-secondary text-xs py-2 text-red-600 dark:text-red-400 flex items-center justify-center gap-1"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Received Requests ({receivedRequests.length})
            </h2>
            {receivedRequests.length === 0 ? (
              <p className="text-sm text-secondary-400 dark:text-secondary-500">No incoming requests</p>
            ) : (
              receivedRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between p-3 rounded-xl surface-muted">
                  <Link to={`/profile/${req.requester?._id}`} className="font-medium text-secondary-900 dark:text-white hover:text-primary-600">
                    {req.requester?.profile?.fullName || req.requester?.username}
                    <span className="text-xs text-secondary-500 dark:text-secondary-400 ml-2">@{req.requester?.username}</span>
                  </Link>
                  <div className="flex gap-2">
                    <button onClick={() => handleAcceptRequest(req._id)} className="btn btn-primary text-xs py-1.5 px-3">
                      Accept
                    </button>
                    <button onClick={() => handleRejectRequest(req._id)} className="btn btn-secondary text-xs py-1.5 px-3">
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Sent Requests ({sentRequests.length})
            </h2>
            {sentRequests.length === 0 ? (
              <p className="text-sm text-secondary-400 dark:text-secondary-500">No sent pending requests</p>
            ) : (
              sentRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between p-3 rounded-xl surface-muted">
                  <Link to={`/profile/${req.receiver?._id}`} className="font-medium text-secondary-900 dark:text-white hover:text-primary-600">
                    {req.receiver?.profile?.fullName || req.receiver?.username}
                    <span className="text-xs text-secondary-500 dark:text-secondary-400 ml-2">@{req.receiver?.username}</span>
                  </Link>
                  <button
                    onClick={() => handleCancelRequest(req._id)}
                    className="btn btn-secondary text-xs py-1.5 px-3 text-red-600 dark:text-red-400"
                  >
                    Cancel
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Short Videos Spotlight */}
      <ShortVideosStrip section="discover" title="Developer Spotlight Reels" />

      {/* Developer Profile Preview Modal */}
      <Modal
        open={Boolean(previewDev)}
        onClose={() => setPreviewDev(null)}
        title="Developer Preview"
        icon={Users}
        maxWidth="lg"
      >
        {previewDev && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  src={previewDev.avatar}
                  name={previewDev.fullName || previewDev.user?.username}
                  online={Boolean(previewDev.user?.isOnline)}
                  size="lg"
                />
                <div>
                  <h4 className="text-xl font-bold text-secondary-900 dark:text-white">
                    {previewDev.fullName || previewDev.user?.username}
                  </h4>
                  <p className="text-sm text-primary-600 dark:text-primary-400">@{previewDev.user?.username}</p>
                  {previewDev.location && (
                    <p className="text-xs text-secondary-500 dark:text-secondary-400 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {previewDev.location}
                    </p>
                  )}
                </div>
              </div>
              {previewDev.matchPercent > 0 && (
                <span className="badge badge-success">{previewDev.matchPercent}% Skill Match</span>
              )}
            </div>

            <p className="text-sm text-secondary-700 dark:text-secondary-300 leading-relaxed">
              {previewDev.bio || 'No bio added yet.'}
            </p>

            {(previewDev.skills || []).length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400 mb-2">
                  Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewDev.skills.map((s, idx) => (
                    <span key={idx} className="badge badge-primary">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {previewDev.githubUrl && (
                <a href={previewDev.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-xs gap-1.5">
                  <Github className="w-3.5 h-3.5" /> GitHub
                </a>
              )}
              {previewDev.linkedinUrl && (
                <a href={previewDev.linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-xs gap-1.5">
                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                </a>
              )}
              {previewDev.portfolioUrl && (
                <a href={previewDev.portfolioUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-xs gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Portfolio
                </a>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-secondary-200 dark:border-secondary-800">
              <Link
                to={`/profile/${previewDev.user?._id}`}
                onClick={() => setPreviewDev(null)}
                className="btn btn-secondary"
              >
                Full Profile
              </Link>
              {previewDev.connectionStatus === 'none' && (
                <button onClick={() => handleSendRequest(previewDev.user?._id)} className="btn btn-primary gap-1.5">
                  <UserPlus className="w-4 h-4" /> Connect
                </button>
              )}
              {previewDev.connectionStatus === 'pending_sent' && (
                <button onClick={() => handleCancelRequest(previewDev.connectionId)} className="btn btn-secondary text-amber-600 gap-1.5">
                  <X className="w-4 h-4" /> Cancel Request
                </button>
              )}
              {previewDev.connectionStatus === 'pending_received' && (
                <button onClick={() => handleAcceptRequest(previewDev.connectionId)} className="btn btn-primary gap-1.5">
                  <Check className="w-4 h-4" /> Accept
                </button>
              )}
              {previewDev.connectionStatus === 'connected' && (
                <>
                  <button onClick={() => handleRemoveConnection(previewDev.user?._id)} className="btn btn-secondary text-red-600 gap-1.5">
                    <UserMinus className="w-4 h-4" /> Disconnect
                  </button>
                  <button onClick={() => handleMessage(previewDev.user?._id)} className="btn btn-accent gap-1.5">
                    <MessageSquare className="w-4 h-4" /> Message
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Discover;
