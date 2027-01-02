import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { SOCKET_URL, uploadSingleFile, uploadVideoFile, downloadMediaFile, getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Avatar, CodeBlock, EmptyState, ListSkeleton, ShortVideosStrip } from '../components/ui';
import StoryBar from '../components/stories/StoryBar';
import {
  Heart,
  MessageCircle,
  Share2,
  Download,
  Sparkles,
  Send,
  Image as ImageIcon,
  Film,
  Edit,
  Trash2,
  X,
  Search,
  Flag,
  Reply,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Code2,
  Hash,
} from 'lucide-react';
import toast from 'react-hot-toast';

const CODE_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'go',
  'rust',
  'cpp',
  'sql',
  'bash',
  'json',
];

const Feed = () => {
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;

  const [posts, setPosts] = useState([]);
  const [trendingTags, setTrendingTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [postImages, setPostImages] = useState([]);
  const [postVideo, setPostVideo] = useState(null);
  const [showCodeComposer, setShowCodeComposer] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState({ language: 'javascript', filename: '', code: '' });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeHashtag, setActiveHashtag] = useState('');
  const [feedMode, setFeedMode] = useState('all'); // 'all' | 'bookmarked'
  const [sortBy, setSortBy] = useState('latest'); // 'latest' | 'popular'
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
  const videoInputRef = useRef(null);

  const resolveMediaUrl = (url = '') => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${SOCKET_URL}${url}`);

  const fetchTrendingTags = useCallback(async () => {
    try {
      const res = await api.get('/posts/trending-hashtags');
      setTrendingTags(res.data.data || []);
    } catch {
      // ignore
    }
  }, []);

  const fetchPosts = useCallback(
    async (searchOverride) => {
      setLoading(true);
      try {
        const q = searchOverride !== undefined ? searchOverride : searchQuery;
        const params = { page, limit: 10, sort: sortBy };
        if (q.trim()) params.search = q.trim();
        if (activeHashtag) params.hashtag = activeHashtag;
        if (feedMode === 'bookmarked') params.bookmarked = 'true';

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
    },
    [page, searchQuery, activeHashtag, feedMode, sortBy]
  );

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  useEffect(() => {
    fetchTrendingTags();
  }, [fetchTrendingTags]);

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

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Video must be under 50MB');
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadVideoFile(file, setUploadProgress);
      setPostVideo({
        url: uploaded.url,
        publicId: uploaded.publicId || '',
        thumbnailUrl: uploaded.thumbnailUrl || '',
        duration: uploaded.duration || 0,
      });
      toast.success('Video attached');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Video upload failed'));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleCreatePost = async () => {
    if (!newPost.trim()) return;

    try {
      const payload = {
        content: newPost.trim(),
        images: postImages,
      };
      if (postVideo?.url) {
        payload.video = postVideo;
      }
      if (showCodeComposer && codeSnippet.code.trim()) {
        payload.codeSnippet = codeSnippet;
      }

      await api.post('/posts', payload);
      setNewPost('');
      setPostImages([]);
      setPostVideo(null);
      setCodeSnippet({ language: 'javascript', filename: '', code: '' });
      setShowCodeComposer(false);
      toast.success('Post published!');
      setPage(1);
      fetchPosts();
      fetchTrendingTags();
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
      fetchTrendingTags();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update post'));
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await api.delete(`/posts/${postId}`);
      toast.success('Post deleted');
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      fetchTrendingTags();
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

  const handleBookmark = async (postId) => {
    try {
      const res = await api.post(`/posts/${postId}/bookmark`);
      const updated = res.data.data;
      if (feedMode === 'bookmarked' && !updated.bookmarks?.includes(currentUserId)) {
        setPosts((prev) => prev.filter((p) => p._id !== postId));
      } else {
        setPosts((prev) => prev.map((p) => (p._id === postId ? updated : p)));
      }
      toast.success(res.data.message || 'Updated bookmark');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update bookmark'));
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

  const handleShare = async (post) => {
    const shareText = `${post.author?.username}: "${post.content.slice(0, 120)}" — DevConnect`;
    navigator.clipboard?.writeText(shareText);
    toast.success('Post snippet copied to clipboard!');
    try {
      const res = await api.post(`/posts/${post._id}/share`);
      const nextCount = res.data?.data?.sharesCount;
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, sharesCount: nextCount ?? (p.sharesCount || 0) + 1 } : p))
      );
    } catch {
      // ignore counter sync failure
    }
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

  const renderContentWithHashtags = (text) => {
    const parts = String(text).split(/(#[a-zA-Z0-9_-]{2,32}|@[a-zA-Z0-9_]{3,20})/g);
    return parts.map((part, idx) => {
      if (/^#[a-zA-Z0-9_-]{2,32}$/.test(part)) {
        const tag = part.slice(1).toLowerCase();
        return (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setActiveHashtag(tag);
              setPage(1);
            }}
            className="text-primary-600 dark:text-primary-400 font-medium hover:underline"
          >
            {part}
          </button>
        );
      }
      if (/^@[a-zA-Z0-9_]{3,20}$/.test(part)) {
        return (
          <span key={idx} className="text-violet-600 dark:text-violet-400 font-medium">
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      {/* Developer Stories Carousel */}
      <StoryBar />

      {/* Short Videos Highlight Strip */}
      <ShortVideosStrip section="feed" title="Feed Short Videos" />

      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">Social Feed</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">Share technical knowledge and code snippets with developers</p>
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

      {/* Feed Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-white dark:bg-secondary-900 p-1 rounded-xl border border-secondary-200 dark:border-secondary-800">
          <button
            type="button"
            onClick={() => {
              setFeedMode('all');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              feedMode === 'all'
                ? 'bg-primary-600 text-white'
                : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
            }`}
          >
            All Updates
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedMode('bookmarked');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${
              feedMode === 'bookmarked'
                ? 'bg-primary-600 text-white'
                : 'text-secondary-600 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Bookmarks
          </button>
        </div>

        <select
          aria-label="Sort posts"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="input w-auto py-1.5 text-sm"
        >
          <option value="latest">Latest</option>
          <option value="recommended">Recommended</option>
          <option value="popular">Most Liked</option>
        </select>
      </div>

      {/* Trending Hashtags */}
      {(trendingTags.length > 0 || activeHashtag) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-secondary-500 dark:text-secondary-400 inline-flex items-center gap-1">
            <Hash className="w-3.5 h-3.5" />
            Topics:
          </span>
          {trendingTags.map((t) => (
            <button
              key={t.tag}
              type="button"
              onClick={() => {
                setActiveHashtag(activeHashtag === t.tag ? '' : t.tag);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                activeHashtag === t.tag
                  ? 'bg-primary-600 text-white'
                  : 'bg-white dark:bg-secondary-900 border border-secondary-200 dark:border-secondary-800 text-secondary-700 dark:text-secondary-300 hover:border-primary-400'
              }`}
            >
              #{t.tag} ({t.count})
            </button>
          ))}
          {activeHashtag && (
            <button
              type="button"
              onClick={() => {
                setActiveHashtag('');
                setPage(1);
              }}
              className="text-xs text-primary-600 dark:text-primary-400 hover:underline ml-auto"
            >
              Clear #{activeHashtag}
            </button>
          )}
        </div>
      )}

      {/* Create Post Card */}
      <div className="card p-6">
        <div className="flex gap-4">
          <div className="w-11 h-11 bg-primary-600 dark:bg-primary-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 space-y-3">
            <textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="Share a technical insight, code snippet, or update (use #hashtags)..."
              className="input resize-none"
              rows={3}
            />

            {showCodeComposer && (
              <div className="p-3.5 rounded-xl surface-muted space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={codeSnippet.language}
                    onChange={(e) => setCodeSnippet((prev) => ({ ...prev, language: e.target.value }))}
                    className="input py-1.5 text-sm"
                  >
                    {CODE_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Filename (optional, e.g. app.js)"
                    value={codeSnippet.filename}
                    onChange={(e) => setCodeSnippet((prev) => ({ ...prev, filename: e.target.value }))}
                    className="input py-1.5 text-sm"
                  />
                </div>
                <textarea
                  value={codeSnippet.code}
                  onChange={(e) => setCodeSnippet((prev) => ({ ...prev, code: e.target.value }))}
                  placeholder="Paste your code snippet here..."
                  rows={4}
                  className="input font-mono text-xs sm:text-sm"
                />
              </div>
            )}

            {postImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {postImages.map((img, idx) => (
                  <div key={idx} className="relative w-24 h-24 rounded-xl overflow-hidden border border-secondary-200 dark:border-secondary-700">
                    <img src={img} alt="attachment" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded-full"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {postVideo?.url && (
              <div className="relative rounded-xl overflow-hidden border border-secondary-200 dark:border-white/10 bg-black max-w-md">
                <video src={resolveMediaUrl(postVideo.url)} controls className="w-full max-h-64 object-contain" />
                <button
                  type="button"
                  onClick={() => setPostVideo(null)}
                  className="absolute top-2 right-2 p-1 bg-black/70 text-white rounded-full"
                  aria-label="Remove video"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1.5 text-secondary-500 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span className="text-sm">{uploading ? `Uploading ${uploadProgress}%...` : 'Image'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1.5 text-secondary-500 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  <Film className="w-4 h-4" />
                  <span className="text-sm">Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCodeComposer((prev) => !prev)}
                  className={`flex items-center gap-1.5 transition-colors ${
                    showCodeComposer
                      ? 'text-primary-600 dark:text-primary-400 font-medium'
                      : 'text-secondary-500 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400'
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  <span className="text-sm">Code Snippet</span>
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
        <ListSkeleton count={3} />
      ) : (
        <>
          {posts.map((post) => {
            const isOwner = post.author?._id === currentUserId;
            const isLiked = post.likes?.some((l) => (l._id || l) === currentUserId);
            const isBookmarked = post.bookmarks?.some((b) => (b._id || b) === currentUserId);
            const comments = commentsByPost[post._id] || [];

            return (
              <div key={post._id} className="card p-6">
                <div className="flex gap-4">
                  <Link to={`/profile/${post.author?._id}`} className="flex-shrink-0">
                    <Avatar
                      src={post.author?.profile?.avatar}
                      name={post.author?.profile?.fullName || post.author?.username}
                      size="md"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/profile/${post.author?._id}`}
                          className="font-semibold text-secondary-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400"
                        >
                          {post.author?.profile?.fullName || post.author?.username}
                        </Link>
                        <span className="text-xs text-secondary-400 dark:text-secondary-500">@{post.author?.username}</span>
                        <span className="text-secondary-400">•</span>
                        <span className="text-sm text-secondary-500 dark:text-secondary-400">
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
                              className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg"
                              title="Edit post"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePost(post._id)}
                              className="p-1.5 text-secondary-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg"
                              title="Delete post"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleReportPost(post._id)}
                            className="p-1.5 text-secondary-400 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg"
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
                      <p className="mt-3 text-secondary-700 dark:text-secondary-200 leading-relaxed whitespace-pre-wrap">
                        {renderContentWithHashtags(post.content)}
                      </p>
                    )}

                    {post.codeSnippet?.code && (
                      <CodeBlock
                        code={post.codeSnippet.code}
                        language={post.codeSnippet.language}
                        filename={post.codeSnippet.filename}
                      />
                    )}

                    {post.video?.url && (
                      <div className="mt-4 space-y-2">
                        <div className="rounded-xl overflow-hidden border border-secondary-200 dark:border-white/10 bg-black">
                          <video
                            src={resolveMediaUrl(post.video.url)}
                            poster={post.video.thumbnailUrl ? resolveMediaUrl(post.video.thumbnailUrl) : undefined}
                            controls
                            preload="metadata"
                            playsInline
                            className="w-full max-h-[420px] object-contain"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              toast.success('Downloading video...');
                              downloadMediaFile(post.video.url, `codemandli-post-video-${post._id.slice(-6)}`);
                            }}
                            className="btn btn-secondary text-xs py-1 px-2.5 gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Video
                          </button>
                        </div>
                      </div>
                    )}

                    {post.images?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                        {post.images.map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="Post visual"
                            loading="lazy"
                            className="rounded-xl max-h-72 w-full object-cover border border-secondary-200 dark:border-secondary-800"
                          />
                        ))}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex items-center justify-between mt-5 pt-4 border-t border-secondary-100 dark:border-secondary-800">
                      <div className="flex items-center gap-6">
                        <button
                          onClick={() => handleLike(post._id)}
                          className={`flex items-center gap-2 transition-colors group ${
                            isLiked ? 'text-red-500 font-semibold' : 'text-secondary-500 dark:text-secondary-400 hover:text-red-500'
                          }`}
                        >
                          <Heart className={`w-5 h-5 group-hover:scale-110 transition-transform ${isLiked ? 'fill-current' : ''}`} />
                          <span className="text-sm font-medium">{post.likes?.length || 0}</span>
                        </button>

                        <button
                          onClick={() => toggleComments(post._id)}
                          className="flex items-center gap-2 text-secondary-500 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors group"
                        >
                          <MessageCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                          <span className="text-sm font-medium">{post.comments?.length || 0}</span>
                        </button>

                        <button
                          onClick={() => handleShare(post)}
                          className="flex items-center gap-2 text-secondary-500 dark:text-secondary-400 hover:text-accent-600 dark:hover:text-accent-400 transition-colors group"
                        >
                          <Share2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                          <span className="text-sm font-medium">
                            Share{post.sharesCount > 0 ? ` (${post.sharesCount})` : ''}
                          </span>
                        </button>
                      </div>

                      <button
                        onClick={() => handleBookmark(post._id)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isBookmarked
                            ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/50'
                            : 'text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400'
                        }`}
                        title={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
                      >
                        <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Comments Section */}
                    {openComments[post._id] && (
                      <div className="mt-4 pt-4 border-t border-secondary-100 dark:border-secondary-800 space-y-4">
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
                            <p className="text-xs text-secondary-400 dark:text-secondary-500">No comments yet. Start the discussion!</p>
                          ) : (
                            comments.map((comment) => (
                              <div key={comment._id} className="p-3 rounded-xl surface-muted space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold text-secondary-900 dark:text-white">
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
                                      className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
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
                                <p className="text-sm text-secondary-700 dark:text-secondary-300">{comment.content}</p>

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
                                  <div className="pl-4 border-l-2 border-primary-200 dark:border-primary-800 space-y-2 mt-2">
                                    {comment.replies.map((rep) => (
                                      <div key={rep._id} className="text-xs">
                                        <span className="font-semibold text-secondary-900 dark:text-white">
                                          @{rep.author?.username}:{' '}
                                        </span>
                                        <span className="text-secondary-700 dark:text-secondary-300">{rep.content}</span>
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
            <EmptyState
              icon={Sparkles}
              title={feedMode === 'bookmarked' ? 'No saved posts yet' : 'No posts yet'}
              description={
                feedMode === 'bookmarked'
                  ? 'Bookmark posts in your feed to revisit them here.'
                  : 'Be the first to share something with the community!'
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
    </div>
  );
};

export default Feed;
