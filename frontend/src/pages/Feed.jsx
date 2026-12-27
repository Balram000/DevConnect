import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api, { uploadSingleFile, getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  Heart,
  MessageCircle,
  Share2,
  Sparkles,
  Send,
  Image as ImageIcon,
  Edit,
  Trash2,
  X,
  Search,
  Flag,
  Reply,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

const Feed = () => {
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [postImages, setPostImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, currentPage: 1 });

  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState('');

  const [openComments, setOpenComments] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [replyingTo, setReplyingTo] = useState({});
  const [replyInputs, setReplyInputs] = useState({});

  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchPosts();
  }, [page]);

  const fetchPosts = async (searchOverride) => {
    setLoading(true);
    try {
      const q = searchOverride !== undefined ? searchOverride : searchQuery;
      const params = { page, limit: 10 };
      if (q.trim()) params.search = q.trim();

      const response = await api.get('/posts', { params });
      const payload = response.data.data;
      setPosts(payload.data || payload.results || []);
      if (payload.pagination) {
        setPagination(payload.pagination);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load posts'));
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadSingleFile(file, setUploadProgress);
      setPostImages((prev) => [...prev, uploaded.url]);
      toast.success('Image attached');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Image upload failed'));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreatePost = async () => {
    if (!newPost.trim()) return;

    try {
      await api.post('/posts', { content: newPost.trim(), images: postImages });
      setNewPost('');
      setPostImages([]);
      toast.success('Post published!');
      setPage(1);
      fetchPosts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create post'));
    }
  };

  const handleUpdatePost = async (postId) => {
    if (!editContent.trim()) return;
    try {
      await api.put(`/posts/${postId}`, { content: editContent.trim() });
      toast.success('Post updated');
      setEditingPostId(null);
      setEditContent('');
      fetchPosts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update post'));
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await api.delete(`/posts/${postId}`);
      toast.success('Post deleted');
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete post'));
    }
  };

  const handleLike = async (postId) => {
    try {
      const res = await api.post(`/posts/${postId}/like`);
      const updated = res.data.data;
      setPosts((prev) => prev.map((p) => (p._id === postId ? updated : p)));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to like post'));
    }
  };

  const toggleComments = async (postId) => {
    const nextOpen = !openComments[postId];
    setOpenComments((prev) => ({ ...prev, [postId]: nextOpen }));
    if (nextOpen) {
      await loadComments(postId);
    }
  };

  const loadComments = async (postId) => {
    try {
      const res = await api.get(`/posts/${postId}/comments`);
      const list = res.data.data.data || [];
      setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load comments'));
    }
  };

  const handleCreateComment = async (postId) => {
    const content = commentInputs[postId]?.trim();
    if (!content) return;
    try {
      await api.post(`/comments/posts/${postId}/comments`, { content });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      await loadComments(postId);
      fetchPosts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to add comment'));
    }
  };

  const handleReplyComment = async (postId, commentId) => {
    const content = replyInputs[commentId]?.trim();
    if (!content) return;
    try {
      await api.post(`/comments/${commentId}/reply`, { content });
      setReplyInputs((prev) => ({ ...prev, [commentId]: '' }));
      setReplyingTo((prev) => ({ ...prev, [commentId]: false }));
      await loadComments(postId);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to post reply'));
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      toast.success('Comment deleted');
      await loadComments(postId);
      fetchPosts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete comment'));
    }
  };

  const handleShare = (post) => {
    const shareText = `${post.author?.username}: "${post.content.slice(0, 120)}" - CodeMandli`;
    navigator.clipboard?.writeText(shareText);
    toast.success('Post link/snippet copied to clipboard!');
  };

  const handleReportPost = async (postId) => {
    const reason = window.prompt('Reason for reporting this post:');
    if (!reason || !reason.trim()) return;
    try {
      await api.post('/reports', { reportedPost: postId, reason });
      toast.success('Post reported to moderators');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit report'));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-slide-up">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Social Feed</h1>
          <p className="text-secondary-500 mt-1">Share technical knowledge and stay updated with developers</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            fetchPosts(searchQuery);
          }}
          className="relative w-full sm:w-64"
        >
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
          <input
            type="text"
            placeholder="Search posts..."
            className="input pl-10 py-2 text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      {/* Create Post Card */}
      <div className="card p-6">
        <div className="flex gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="Share a technical insight, code snippet, or update with the community..."
              className="input resize-none"
              rows={3}
            />

            {postImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {postImages.map((img, idx) => (
                  <div key={idx} className="relative w-24 h-24 rounded-xl overflow-hidden border border-secondary-200">
                    <img src={img} alt="attachment" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between mt-4">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 text-secondary-500 hover:text-primary-600 transition-colors"
                >
                  <ImageIcon className="w-5 h-5" />
                  <span className="text-sm">{uploading ? `Uploading ${uploadProgress}%...` : 'Add Image'}</span>
                </button>
              </div>
              <button
                onClick={handleCreatePost}
                disabled={!newPost.trim() || uploading}
                className="btn btn-primary flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                Post
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Posts */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl skeleton"></div>
          ))}
        </div>
      ) : (
        <>
          {posts.map((post) => {
            const isOwner = post.author?._id === currentUserId;
            const isLiked = post.likes?.some((l) => (l._id || l) === currentUserId);
            const comments = commentsByPost[post._id] || [];

            return (
              <div key={post._id} className="card p-6 hover:shadow-medium transition-shadow duration-300">
                <div className="flex gap-4">
                  <Link
                    to={`/profile/${post.author?._id}`}
                    className="w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden"
                  >
                    {post.author?.profile?.avatar ? (
                      <img src={post.author.profile.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-semibold">
                        {post.author?.username?.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/profile/${post.author?._id}`}
                          className="font-semibold text-secondary-900 hover:text-primary-600"
                        >
                          {post.author?.profile?.fullName || post.author?.username}
                        </Link>
                        <span className="text-xs text-secondary-400">@{post.author?.username}</span>
                        <span className="text-secondary-400">•</span>
                        <span className="text-sm text-secondary-500">
                          {new Date(post.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {isOwner ? (
                          <>
                            <button
                              onClick={() => {
                                setEditingPostId(post._id);
                                setEditContent(post.content);
                              }}
                              className="p-1.5 text-secondary-400 hover:text-primary-600 rounded-lg"
                              title="Edit post"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePost(post._id)}
                              className="p-1.5 text-secondary-400 hover:text-red-600 rounded-lg"
                              title="Delete post"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleReportPost(post._id)}
                            className="p-1.5 text-secondary-400 hover:text-amber-600 rounded-lg"
                            title="Report post"
                          >
                            <Flag className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {editingPostId === post._id ? (
                      <div className="mt-3 space-y-2">
                        <textarea
                          className="input"
                          rows={3}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                        />
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setEditingPostId(null)} className="btn btn-secondary text-xs py-1.5">
                            Cancel
                          </button>
                          <button onClick={() => handleUpdatePost(post._id)} className="btn btn-primary text-xs py-1.5">
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-secondary-700 leading-relaxed whitespace-pre-wrap">{post.content}</p>
                    )}

                    {post.images?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                        {post.images.map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="Post visual"
                            className="rounded-xl max-h-72 w-full object-cover border border-secondary-200"
                          />
                        ))}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex items-center gap-6 mt-6 pt-4 border-t border-secondary-100">
                      <button
                        onClick={() => handleLike(post._id)}
                        className={`flex items-center gap-2 transition-colors group ${
                          isLiked ? 'text-red-500 font-semibold' : 'text-secondary-500 hover:text-red-500'
                        }`}
                      >
                        <Heart className={`w-5 h-5 group-hover:scale-110 transition-transform ${isLiked ? 'fill-current' : ''}`} />
                        <span className="text-sm font-medium">{post.likes?.length || 0}</span>
                      </button>

                      <button
                        onClick={() => toggleComments(post._id)}
                        className="flex items-center gap-2 text-secondary-500 hover:text-primary-600 transition-colors group"
                      >
                        <MessageCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-medium">{post.comments?.length || 0}</span>
                      </button>

                      <button
                        onClick={() => handleShare(post)}
                        className="flex items-center gap-2 text-secondary-500 hover:text-accent-600 transition-colors group"
                      >
                        <Share2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-medium">Share</span>
                      </button>
                    </div>

                    {/* Comments Section */}
                    {openComments[post._id] && (
                      <div className="mt-4 pt-4 border-t border-secondary-100 space-y-4">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Write a comment..."
                            className="input py-2 text-sm flex-1"
                            value={commentInputs[post._id] || ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [post._id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCreateComment(post._id);
                              }
                            }}
                          />
                          <button
                            onClick={() => handleCreateComment(post._id)}
                            className="btn btn-primary text-xs py-2 px-4"
                          >
                            Comment
                          </button>
                        </div>

                        <div className="space-y-3">
                          {comments.length === 0 ? (
                            <p className="text-xs text-secondary-400">No comments yet. Start the discussion!</p>
                          ) : (
                            comments.map((comment) => (
                              <div key={comment._id} className="p-3 rounded-xl bg-secondary-50 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold text-secondary-900">
                                    @{comment.author?.username}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() =>
                                        setReplyingTo((prev) => ({
                                          ...prev,
                                          [comment._id]: !prev[comment._id],
                                        }))
                                      }
                                      className="text-xs text-primary-600 hover:underline flex items-center gap-1"
                                    >
                                      <Reply className="w-3 h-3" />
                                      Reply
                                    </button>
                                    {comment.author?._id === currentUserId && (
                                      <button
                                        onClick={() => handleDeleteComment(post._id, comment._id)}
                                        className="text-xs text-red-500 hover:underline"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm text-secondary-700">{comment.content}</p>

                                {replyingTo[comment._id] && (
                                  <div className="flex gap-2 mt-2">
                                    <input
                                      type="text"
                                      placeholder="Write a reply..."
                                      className="input py-1.5 text-xs flex-1"
                                      value={replyInputs[comment._id] || ''}
                                      onChange={(e) =>
                                        setReplyInputs((prev) => ({ ...prev, [comment._id]: e.target.value }))
                                      }
                                    />
                                    <button
                                      onClick={() => handleReplyComment(post._id, comment._id)}
                                      className="btn btn-primary text-xs py-1.5 px-3"
                                    >
                                      Send
                                    </button>
                                  </div>
                                )}

                                {comment.replies?.length > 0 && (
                                  <div className="pl-4 border-l-2 border-primary-200 space-y-2 mt-2">
                                    {comment.replies.map((rep) => (
                                      <div key={rep._id} className="text-xs">
                                        <span className="font-semibold text-secondary-900">
                                          @{rep.author?.username}:{' '}
                                        </span>
                                        <span className="text-secondary-700">{rep.content}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {posts.length === 0 && (
            <div className="card p-12 text-center">
              <div className="w-20 h-20 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Sparkles className="w-10 h-10 text-secondary-400" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-2">No posts yet</h3>
              <p className="text-secondary-500">Be the first to share something with the community!</p>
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
    </div>
  );
};

export default Feed;
