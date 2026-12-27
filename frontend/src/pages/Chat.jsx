import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api, { uploadSingleFile, getErrorMessage } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import {
  Send,
  Plus,
  MessageSquare,
  Search,
  Sparkles,
  Users,
  X,
  Paperclip,
  CheckCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';

const Chat = () => {
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;
  const { socket, onlineUsers } = useSocket();
  const location = useLocation();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [searchConv, setSearchConv] = useState('');
  const [loading, setLoading] = useState(true);
  const [typingUser, setTypingUser] = useState(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState('');

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (location.state?.conversationId && conversations.length > 0) {
      const target = conversations.find((c) => c._id === location.state.conversationId);
      if (target) setSelectedConversation(target);
    }
  }, [location.state, conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!selectedConversation) return;

    fetchMessages(selectedConversation._id);
    markConversationRead(selectedConversation._id);

    if (!socket) return;

    socket.emit('conversation:join', selectedConversation._id);

    const handleReceive = (message) => {
      if (message.conversation === selectedConversation._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        if (message.sender?._id !== currentUserId) {
          socket.emit('message:read', { conversationId: selectedConversation._id });
        }
      }
      fetchConversations();
    };

    const handleTypingStart = ({ conversationId, userId, username }) => {
      if (conversationId === selectedConversation._id && userId !== currentUserId) {
        setTypingUser(username || 'Someone');
      }
    };

    const handleTypingStop = ({ conversationId, userId }) => {
      if (conversationId === selectedConversation._id && userId !== currentUserId) {
        setTypingUser(null);
      }
    };

    const handleMessageRead = ({ conversationId, userId }) => {
      if (conversationId === selectedConversation._id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.readBy?.some((r) => (r._id || r) === userId)
              ? m
              : { ...m, readBy: [...(m.readBy || []), userId] }
          )
        );
      }
    };

    socket.on('message:receive', handleReceive);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    socket.on('message:read', handleMessageRead);

    return () => {
      socket.emit('conversation:leave', selectedConversation._id);
      socket.off('message:receive', handleReceive);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
      socket.off('message:read', handleMessageRead);
      setTypingUser(null);
    };
  }, [selectedConversation?._id, socket]);

  const fetchConversations = async () => {
    try {
      const response = await api.get('/chat/conversations');
      setConversations(response.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load conversations'));
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await api.get(`/chat/conversations/${conversationId}/messages`);
      setMessages(response.data.data.messages || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load messages'));
    }
  };

  const markConversationRead = async (conversationId) => {
    try {
      await api.put(`/chat/conversations/${conversationId}/read`);
      if (socket) {
        socket.emit('message:read', { conversationId });
      }
    } catch {
      // ignore
    }
  };

  const handleTyping = (value) => {
    setNewMessage(value);
    if (!socket || !selectedConversation) return;
    socket.emit('typing:start', { conversationId: selectedConversation._id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId: selectedConversation._id });
    }, 1500);
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && attachments.length === 0) || !selectedConversation) return;
    const content = newMessage.trim();

    try {
      if (socket && socket.connected) {
        socket.emit('message:send', {
          conversationId: selectedConversation._id,
          content,
          attachments,
        });
        socket.emit('typing:stop', { conversationId: selectedConversation._id });
      } else {
        const res = await api.post(`/chat/conversations/${selectedConversation._id}/messages`, {
          content,
          attachments,
        });
        setMessages((prev) => [...prev, res.data.data]);
        fetchConversations();
      }
      setNewMessage('');
      setAttachments([]);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send message'));
    }
  };

  const handleAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadSingleFile(file);
      setAttachments((prev) => [...prev, uploaded.url]);
      toast.success('File attached');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Attachment upload failed'));
    }
  };

  const openNewConversationModal = async () => {
    setShowNewModal(true);
    try {
      const res = await api.get('/users?limit=30');
      const usersList = (res.data.data.data || []).filter((u) => u._id !== currentUserId);
      setAvailableUsers(usersList);
    } catch {
      setAvailableUsers([]);
    }
  };

  const handleUserSearch = async (query) => {
    setUserSearch(query);
    try {
      const res = query.trim()
        ? await api.get('/users/search', { params: { q: query } })
        : await api.get('/users?limit=30');
      const list = query.trim() ? res.data.data.users : res.data.data.data;
      setAvailableUsers((list || []).filter((u) => u._id !== currentUserId));
    } catch {
      // ignore
    }
  };

  const toggleUserSelection = (uid) => {
    if (isGroup) {
      setSelectedUserIds((prev) =>
        prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
      );
    } else {
      setSelectedUserIds([uid]);
    }
  };

  const handleCreateConversation = async (e) => {
    e.preventDefault();
    if (selectedUserIds.length === 0) {
      toast.error('Please select at least one developer');
      return;
    }
    if (isGroup && !groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    try {
      const res = await api.post('/chat/conversations', {
        participantIds: selectedUserIds,
        isGroup,
        groupName: isGroup ? groupName.trim() : '',
      });
      const created = res.data.data;
      setShowNewModal(false);
      setSelectedUserIds([]);
      setGroupName('');
      setIsGroup(false);
      await fetchConversations();
      setSelectedConversation(created);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create conversation'));
    }
  };

  const getConversationTitle = (conv) => {
    if (conv.isGroup) return conv.groupName || 'Group Chat';
    const others = (conv.participants || []).filter((p) => p._id !== currentUserId);
    if (others.length === 0) return 'Conversation';
    return others.map((p) => p.profile?.fullName || p.username).join(', ');
  };

  const isOtherOnline = (conv) => {
    if (!conv || conv.isGroup) return false;
    const other = (conv.participants || []).find((p) => p._id !== currentUserId);
    if (!other) return false;
    return onlineUsers.has(other._id) || other.isOnline;
  };

  const filteredConversations = conversations.filter((c) =>
    getConversationTitle(c).toLowerCase().includes(searchConv.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-slide-up">
      {/* Conversations Sidebar */}
      <div className={`${selectedConversation ? 'hidden md:flex' : 'flex'} w-full md:w-80 card overflow-hidden flex-col`}>
        <div className="p-4 border-b border-secondary-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900">Messages</h2>
            <button
              onClick={openNewConversationModal}
              className="btn btn-primary p-2"
              title="New conversation"
              aria-label="New conversation"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="input pl-10 py-2 text-sm"
              value={searchConv}
              onChange={(e) => setSearchConv(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map((conv) => {
            const online = isOtherOnline(conv);
            return (
              <div
                key={conv._id}
                onClick={() => setSelectedConversation(conv)}
                className={`p-4 cursor-pointer transition-colors border-l-4 ${
                  selectedConversation?._id === conv._id
                    ? 'bg-primary-50 border-primary-500'
                    : 'border-transparent hover:bg-secondary-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-semibold">
                    {conv.isGroup ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      getConversationTitle(conv).charAt(0).toUpperCase()
                    )}
                    {online && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-900 truncate">{getConversationTitle(conv)}</p>
                      {conv.unreadCount > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold bg-primary-600 text-white rounded-full">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-secondary-500 truncate">
                      {conv.lastMessage?.content || 'No messages yet'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredConversations.length === 0 && (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-8 h-8 text-secondary-400" />
              </div>
              <p className="text-secondary-500">No conversations yet</p>
              <button onClick={openNewConversationModal} className="btn btn-primary text-sm mt-4">
                Start a conversation
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`${selectedConversation ? 'flex' : 'hidden md:flex'} flex-1 card flex-col overflow-hidden`}>
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="md:hidden btn btn-ghost p-2"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center text-white font-semibold">
                  {selectedConversation.isGroup ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    getConversationTitle(selectedConversation).charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="font-semibold text-secondary-900">
                    {getConversationTitle(selectedConversation)}
                  </h2>
                  <p className="text-xs text-secondary-500">
                    {typingUser
                      ? `${typingUser} is typing...`
                      : selectedConversation.isGroup
                      ? `${selectedConversation.participants?.length || 0} members`
                      : isOtherOnline(selectedConversation)
                      ? 'Online'
                      : 'Offline'}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-secondary-50/50">
              {messages.map((message) => {
                const isMine = (message.sender?._id || message.sender) === currentUserId;
                const readByOthers = (message.readBy || []).some(
                  (r) => (r._id || r) !== currentUserId
                );
                return (
                  <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-md p-4 rounded-2xl ${
                        isMine
                          ? 'bg-gradient-to-br from-primary-600 to-primary-700 text-white shadow-glow'
                          : 'bg-white border border-secondary-200 text-secondary-900'
                      }`}
                    >
                      {!isMine && selectedConversation.isGroup && (
                        <p className="text-xs font-semibold text-primary-600 mb-1">
                          @{message.sender?.username}
                        </p>
                      )}
                      <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
                      {message.attachments?.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {message.attachments.map((att, idx) => (
                            <a
                              key={idx}
                              href={att}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`block text-xs underline ${isMine ? 'text-primary-100' : 'text-primary-600'}`}
                            >
                              View Attachment
                            </a>
                          ))}
                        </div>
                      )}
                      <div
                        className={`flex items-center justify-end gap-1.5 text-xs mt-2 ${
                          isMine ? 'text-primary-200' : 'text-secondary-400'
                        }`}
                      >
                        <span>
                          {new Date(message.createdAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isMine && <CheckCheck className={`w-3.5 h-3.5 ${readByOthers ? 'text-accent-300' : 'opacity-60'}`} />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-20 h-20 bg-secondary-100 rounded-full flex items-center justify-center mb-4">
                    <Sparkles className="w-10 h-10 text-secondary-400" />
                  </div>
                  <p className="text-secondary-500">Start the conversation!</p>
                  <p className="text-sm text-secondary-400 mt-1">Send a message to begin chatting</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-secondary-200 bg-white space-y-2">
              {attachments.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {attachments.map((att, i) => (
                    <span key={i} className="badge badge-primary flex items-center gap-1">
                      Attachment {i + 1}
                      <button onClick={() => setAttachments((p) => p.filter((_, idx) => idx !== i))}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-3">
                <input ref={fileInputRef} type="file" onChange={handleAttachment} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-ghost p-3"
                  title="Attach file"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => handleTyping(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type a message..."
                  className="input flex-1"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() && attachments.length === 0}
                  className="btn btn-primary p-3"
                  aria-label="Send message"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full bg-secondary-50/50">
            <div className="text-center p-6">
              <div className="w-24 h-24 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <MessageSquare className="w-12 h-12 text-secondary-400" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-2">Select a conversation</h3>
              <p className="text-secondary-500 mb-4">Choose a conversation or start a new one</p>
              <button onClick={openNewConversationModal} className="btn btn-primary">
                New Chat
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New Conversation Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-glow space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-secondary-900">New Conversation</h3>
              <button onClick={() => setShowNewModal(false)} className="p-2 hover:bg-secondary-100 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateConversation} className="space-y-4">
              <label className="flex items-center gap-2 text-sm font-medium text-secondary-700">
                <input
                  type="checkbox"
                  checked={isGroup}
                  onChange={(e) => {
                    setIsGroup(e.target.checked);
                    setSelectedUserIds([]);
                  }}
                />
                Create Group Chat
              </label>

              {isGroup && (
                <input
                  type="text"
                  placeholder="Group Name *"
                  className="input"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
              )}

              <input
                type="text"
                placeholder="Search developers..."
                className="input"
                value={userSearch}
                onChange={(e) => handleUserSearch(e.target.value)}
              />

              <div className="max-h-56 overflow-y-auto space-y-2 border border-secondary-200 rounded-xl p-2">
                {availableUsers.length === 0 ? (
                  <p className="text-sm text-secondary-400 text-center py-4">No developers found</p>
                ) : (
                  availableUsers.map((u) => {
                    const selected = selectedUserIds.includes(u._id);
                    return (
                      <div
                        key={u._id}
                        onClick={() => toggleUserSelection(u._id)}
                        className={`p-2.5 rounded-lg cursor-pointer flex items-center justify-between ${
                          selected ? 'bg-primary-50 border border-primary-300' : 'hover:bg-secondary-50'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-secondary-900">
                            {u.profile?.fullName || u.username}
                          </p>
                          <p className="text-xs text-secondary-500">@{u.username}</p>
                        </div>
                        {selected && <span className="badge badge-primary">Selected</span>}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Start Chat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
