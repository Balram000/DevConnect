import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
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
} from 'lucide-react';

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

  useEffect(() => {
    if (activeTab === 'discover') {
      fetchDevelopers();
    } else if (activeTab === 'connections') {
      fetchConnections();
    } else {
      fetchRequests();
    }
  }, [activeTab, page]);

  const fetchDevelopers = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9 };
      if (search.trim()) params.search = search.trim();
      if (skillsFilter.trim()) params.skills = skillsFilter.trim();
      if (locationFilter.trim()) params.location = locationFilter.trim();
      if (experienceFilter !== 'all') params.experience = experienceFilter;

      const res = await api.get('/connections/discover', { params });
      setDevelopers(res.data.data.profiles || []);
      setTotalPages(res.data.data.totalPages || 1);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load developers'));
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    setLoading(true);
    try {
      const res = await api.get('/connections');
      setConnections(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load connections'));
    } finally {
      setLoading(false);
    }
  };

  const fetchRequests = async () => {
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
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDevelopers();
  };

  const handleSendRequest = async (userId) => {
    try {
      await api.post(`/connections/${userId}/request`);
      toast.success('Connection request sent');
      fetchDevelopers();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send request'));
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await api.delete(`/connections/${requestId}/cancel`);
      toast.success('Connection request cancelled');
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
    <div className="space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Developer Network</h1>
          <p className="text-secondary-500 mt-1">Discover developers by skills, experience, and location</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-secondary-200">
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
                  : 'text-secondary-600 hover:bg-secondary-100'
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search name or @username..."
                className="input pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="Skills (e.g. React, Node.js)"
              className="input"
              value={skillsFilter}
              onChange={(e) => setSkillsFilter(e.target.value)}
            />
            <input
              type="text"
              placeholder="Location..."
              className="input"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            />
            <div className="flex gap-2">
              <select
                className="input"
                value={experienceFilter}
                onChange={(e) => setExperienceFilter(e.target.value)}
              >
                <option value="all">All Experience</option>
                <option value="experienced">With Work Experience</option>
                <option value="entry">Entry / No Experience Listed</option>
              </select>
              <button type="submit" className="btn btn-primary flex items-center gap-2 whitespace-nowrap">
                <Filter className="w-4 h-4" />
                Search
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl skeleton"></div>
          ))}
        </div>
      ) : activeTab === 'discover' ? (
        <>
          {developers.length === 0 ? (
            <div className="card p-12 text-center">
              <Users className="w-12 h-12 text-secondary-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-secondary-900">No developers found</h3>
              <p className="text-secondary-500 mt-1">Try adjusting your search or skill filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {developers.map((dev) => {
                const uid = dev.user?._id;
                return (
                  <div key={dev._id} className="card p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <Link to={`/profile/${uid}`} className="flex items-center gap-3">
                          <div className="relative">
                            {dev.avatar ? (
                              <img src={dev.avatar} alt={dev.user?.username} className="w-12 h-12 rounded-xl object-cover" />
                            ) : (
                              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                                {dev.user?.username?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            {dev.user?.isOnline && (
                              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-secondary-900 hover:text-primary-600">
                              {dev.fullName || dev.user?.username}
                            </h3>
                            <p className="text-xs text-primary-600">@{dev.user?.username}</p>
                          </div>
                        </Link>
                        <span className="text-xs text-secondary-500 flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          {dev.projectsCount || 0}
                        </span>
                      </div>

                      {dev.location && (
                        <p className="text-xs text-secondary-500 flex items-center gap-1 mb-2">
                          <MapPin className="w-3.5 h-3.5" />
                          {dev.location}
                        </p>
                      )}

                      <p className="text-sm text-secondary-600 line-clamp-2 mb-4">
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

                    <div className="flex items-center gap-2 pt-4 border-t border-secondary-100">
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
                          className="btn btn-secondary text-xs py-2 flex-1 flex items-center justify-center gap-1 text-amber-600"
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
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-secondary-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-secondary p-2"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      ) : activeTab === 'connections' ? (
        connections.length === 0 ? (
          <div className="card p-12 text-center">
            <Users className="w-12 h-12 text-secondary-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-secondary-900">No connections yet</h3>
            <p className="text-secondary-500 mt-1">Explore the Discover tab to connect with developers.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {connections.map((conn) => {
              const myId = currentUser?.id || currentUser?._id;
              const other = conn.requester?._id === myId ? conn.receiver : conn.requester;
              return (
                <div key={conn._id} className="card p-6 flex flex-col justify-between gap-4">
                  <Link to={`/profile/${other?._id}`} className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center text-white font-bold overflow-hidden">
                      {other?.profile?.avatar ? (
                        <img src={other.profile.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        other?.username?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-secondary-900">
                        {other?.profile?.fullName || other?.username}
                      </p>
                      <p className="text-xs text-primary-600">@{other?.username}</p>
                    </div>
                  </Link>
                  <div className="flex gap-2 pt-3 border-t border-secondary-100">
                    <button onClick={() => handleMessage(other?._id)} className="btn btn-primary text-xs py-2 flex-1 flex items-center justify-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message
                    </button>
                    <button
                      onClick={() => handleRemoveConnection(other?._id)}
                      className="btn btn-secondary text-xs py-2 text-red-600 flex items-center justify-center gap-1"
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
            <h2 className="text-lg font-semibold text-secondary-900">
              Received Requests ({receivedRequests.length})
            </h2>
            {receivedRequests.length === 0 ? (
              <p className="text-sm text-secondary-400">No incoming requests</p>
            ) : (
              receivedRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between p-3 rounded-xl bg-secondary-50">
                  <Link to={`/profile/${req.requester?._id}`} className="font-medium text-secondary-900 hover:text-primary-600">
                    {req.requester?.profile?.fullName || req.requester?.username}
                    <span className="text-xs text-secondary-500 ml-2">@{req.requester?.username}</span>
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
            <h2 className="text-lg font-semibold text-secondary-900">
              Sent Requests ({sentRequests.length})
            </h2>
            {sentRequests.length === 0 ? (
              <p className="text-sm text-secondary-400">No sent pending requests</p>
            ) : (
              sentRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between p-3 rounded-xl bg-secondary-50">
                  <Link to={`/profile/${req.receiver?._id}`} className="font-medium text-secondary-900 hover:text-primary-600">
                    {req.receiver?.profile?.fullName || req.receiver?.username}
                    <span className="text-xs text-secondary-500 ml-2">@{req.receiver?.username}</span>
                  </Link>
                  <button
                    onClick={() => handleCancelRequest(req._id)}
                    className="btn btn-secondary text-xs py-1.5 px-3 text-red-600"
                  >
                    Cancel
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Discover;
