import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Download,
  Plus,
  Trash2,
  Film,
  Send,
  X,
} from 'lucide-react';
import { Avatar, EmptyState, Modal, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api, { SOCKET_URL, uploadVideoFile, downloadMediaFile, getErrorMessage } from '../utils/api';

const resolveUrl = (url = '') => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${SOCKET_URL}${url}`);

const VIDEO_SECTIONS = [
  { id: 'all', label: 'All Sections' },
  { id: 'tutorials', label: 'Tutorials' },
  { id: 'projects', label: 'Projects' },
  { id: 'feed', label: 'Feed' },
  { id: 'discover', label: 'Discover' },
  { id: 'profile', label: 'Profile' },
  { id: 'saved', label: 'Saved' },
];

const Reels = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hashtag, setHashtag] = useState('');
  const [activeSection, setActiveSection] = useState(() => searchParams.get('section') || 'all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [section, setSection] = useState('general');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  // Comments drawer
  const [activeVideo, setActiveVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const fetchVideos = useCallback(
    async (pageNum = 1, append = false) => {
      try {
        const res = await api.get('/videos', {
          params: {
            page: pageNum,
            limit: 8,
            ...(hashtag ? { hashtag } : {}),
            ...(activeSection === 'saved'
              ? { bookmarked: true }
              : activeSection !== 'all'
              ? { section: activeSection }
              : {}),
          },
        });
        const list = res.data?.data?.data || [];
        const pagination = res.data?.data?.pagination;
        setVideos((prev) => (append ? [...prev, ...list] : list));
        setHasMore(Boolean(pagination && pageNum < (pagination.totalPages || pagination.pages || 1)));
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load short videos'));
      } finally {
        setLoading(false);
      }
    },
    [hashtag, activeSection]
  );

  useEffect(() => {
    setLoading(true);
    setPage(1);
    fetchVideos(1, false);
  }, [fetchVideos]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Select a video file first.');
    if (file.size > 50 * 1024 * 1024) return toast.error('Video must be under 50 MB.');
    setUploading(true);
    setProgress(5);
    try {
      const uploaded = await uploadVideoFile(file, (p) => setProgress(p));
      const res = await api.post('/videos', {
        videoUrl: uploaded.url,
        videoPublicId: uploaded.publicId || '',
        thumbnailUrl: uploaded.thumbnailUrl || '',
        caption: caption.trim(),
        duration: uploaded.duration || 0,
        section,
      });
      setVideos((prev) => [res.data.data, ...prev]);
      toast.success('Short video published!');
      setUploadOpen(false);
      setFile(null);
      setCaption('');
      setSection('general');
      setProgress(0);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Video upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleLike = async (videoId) => {
    try {
      const res = await api.post(`/videos/${videoId}/like`);
      setVideos((prev) => prev.map((v) => (v._id === videoId ? res.data.data : v)));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to like video'));
    }
  };

  const handleBookmark = async (videoId) => {
    try {
      const res = await api.post(`/videos/${videoId}/bookmark`);
      setVideos((prev) =>
        prev.map((v) => (v._id === videoId ? { ...v, bookmarks: res.data.data.bookmarks } : v))
      );
      toast.success(res.data.data.saved ? 'Saved video' : 'Removed from saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save video'));
    }
  };

  const handleShare = async (video) => {
    try {
      await api.post(`/videos/${video._id}/share`);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${window.location.origin}/reels?v=${video._id}`).catch(() => {});
      }
      setVideos((prev) =>
        prev.map((v) => (v._id === video._id ? { ...v, sharesCount: (v.sharesCount || 0) + 1 } : v))
      );
      toast.success('Link copied!');
    } catch {
      // ignore
    }
  };

  const handleDownload = async (video) => {
    toast.success('Downloading video...');
    await downloadMediaFile(video.videoUrl, `codemandli-reel-${video._id.slice(-6)}`);
  };

  const openComments = async (video) => {
    setActiveVideo(video);
    try {
      const res = await api.get(`/videos/${video._id}/comments`);
      setComments(res.data?.data || []);
    } catch {
      setComments([]);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !activeVideo) return;
    try {
      const res = await api.post(`/videos/${activeVideo._id}/comments`, { content: commentText.trim() });
      setComments((prev) => [res.data.data, ...prev]);
      setVideos((prev) =>
        prev.map((v) =>
          v._id === activeVideo._id
            ? { ...v, comments: [...(v.comments || []), res.data.data._id] }
            : v
        )
      );
      setCommentText('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to post comment'));
    }
  };

  const handleDelete = async (videoId) => {
    if (!window.confirm('Delete this short video?')) return;
    try {
      await api.delete(`/videos/${videoId}`);
      setVideos((prev) => prev.filter((v) => v._id !== videoId));
      toast.success('Video deleted');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete video'));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-secondary-900 dark:text-white flex items-center gap-2">
            <Film className="w-6 h-6 text-primary-500" /> Developer Short Videos
          </h1>
          <p className="text-sm text-secondary-500 dark:text-secondary-400">
            Quick coding tips, demos, and project showcases from the community.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hashtag && (
            <button onClick={() => setHashtag('')} className="btn btn-secondary text-xs py-2">
              #{hashtag} <X className="w-3.5 h-3.5 ml-1" />
            </button>
          )}
          <button onClick={() => setUploadOpen(true)} className="btn btn-primary">
            <Plus className="w-4 h-4 mr-1.5" /> Upload Video
          </button>
        </div>
      </div>

      {/* Section Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {VIDEO_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => {
              setActiveSection(sec.id);
              if (sec.id === 'all') setSearchParams({});
              else setSearchParams({ section: sec.id });
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              activeSection === sec.id
                ? 'bg-primary-600 text-white'
                : 'bg-white dark:bg-secondary-900 border border-secondary-200 dark:border-white/[0.08] text-secondary-700 dark:text-secondary-300 hover:border-primary-400'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="max-w-md mx-auto space-y-6">
          <Skeleton className="h-[520px] rounded-3xl" />
        </div>
      ) : videos.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No short videos yet"
          description="Share a 60-second demo, debugging trick, or architecture walkthrough."
          action={
            <button onClick={() => setUploadOpen(true)} className="btn btn-primary">
              <Plus className="w-4 h-4 mr-1.5" /> Upload First Video
            </button>
          }
        />
      ) : (
        <div className="max-w-md mx-auto space-y-8">
          {videos.map((v) => {
            const isLiked = (v.likes || []).some((id) => (id?._id || id) === user?._id);
            const isSaved = (v.bookmarks || []).some((id) => (id?._id || id) === user?._id);
            const isOwner = v.author?._id === user?._id || user?.role === 'admin';
            return (
              <div
                key={v._id}
                className="relative rounded-3xl overflow-hidden bg-black border border-secondary-200 dark:border-white/10 shadow-xl"
              >
                <video
                  src={resolveUrl(v.videoUrl)}
                  poster={v.thumbnailUrl ? resolveUrl(v.thumbnailUrl) : undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full aspect-[9/14] object-contain bg-black"
                />

                {/* Action Rail */}
                <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4 text-white">
                  <button
                    onClick={() => handleLike(v._id)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Like video"
                  >
                    <span className={`p-2.5 rounded-full bg-black/50 backdrop-blur ${isLiked ? 'text-rose-500' : 'text-white'}`}>
                      <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-semibold">{v.likes?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => openComments(v)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Comments"
                  >
                    <span className="p-2.5 rounded-full bg-black/50 backdrop-blur">
                      <MessageCircle className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold">{v.comments?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => handleBookmark(v._id)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Save video"
                  >
                    <span className={`p-2.5 rounded-full bg-black/50 backdrop-blur ${isSaved ? 'text-primary-400' : 'text-white'}`}>
                      <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                    </span>
                  </button>
                  <button
                    onClick={() => handleShare(v)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Share video"
                  >
                    <span className="p-2.5 rounded-full bg-black/50 backdrop-blur">
                      <Share2 className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold">{v.sharesCount || 0}</span>
                  </button>
                  <button
                    onClick={() => handleDownload(v)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Download video"
                    title="Download video"
                  >
                    <span className="p-2.5 rounded-full bg-black/50 backdrop-blur hover:bg-primary-600/80 transition-colors">
                      <Download className="w-5 h-5" />
                    </span>
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => handleDelete(v._id)}
                      className="p-2.5 rounded-full bg-black/50 text-red-400 hover:bg-black/80"
                      aria-label="Delete video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Caption & Creator Overlay */}
                <div className="p-4 bg-gradient-to-t from-black via-black/95 to-black/70 text-white space-y-2">
                  <Link to={`/profile/${v.author?._id}`} className="flex items-center gap-2.5">
                    <Avatar src={v.author?.profile?.avatar} name={v.author?.username} size="sm" />
                    <span className="text-sm font-semibold">@{v.author?.username}</span>
                  </Link>
                  {v.caption && <p className="text-xs text-white/90">{v.caption}</p>}
                  {v.hashtags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {v.hashtags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setHashtag(tag)}
                          className="text-[11px] font-medium text-primary-300 hover:underline"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {hasMore && (
            <div className="text-center">
              <button
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  fetchVideos(next, true);
                }}
                className="btn btn-secondary"
              >
                Load More Videos
              </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Video Modal */}
      <Modal open={uploadOpen} onClose={() => !uploading && setUploadOpen(false)} title="Upload Short Video" icon={Film} maxWidth="md">
        <form onSubmit={handleUpload} className="space-y-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full py-10 rounded-2xl border-2 border-dashed border-secondary-300 dark:border-white/15 hover:border-primary-500 text-center"
          >
            <Film className="w-8 h-8 mx-auto text-primary-500 mb-2" />
            <p className="text-sm font-semibold text-secondary-800 dark:text-white">
              {file ? file.name : 'Choose MP4, WEBM, or MOV video'}
            </p>
            <p className="text-xs text-secondary-500 mt-1">Max 50 MB</p>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <textarea
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption and add hashtags like #react #nodejs..."
            className="input"
          />
          <div>
            <label className="block text-xs font-medium text-secondary-500 dark:text-secondary-400 mb-1">
              Section Tag
            </label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="input text-sm"
            >
              <option value="general">General</option>
              <option value="tutorials">Tutorials</option>
              <option value="projects">Projects Showcase</option>
              <option value="feed">Community Feed</option>
              <option value="discover">Developer Spotlight</option>
              <option value="profile">Profile Intro</option>
            </select>
          </div>
          {uploading && (
            <div className="w-full h-2 rounded-full bg-secondary-200 dark:bg-white/10 overflow-hidden">
              <div className="h-full bg-primary-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} disabled={uploading} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={!file || uploading} className="btn btn-primary">
              {uploading ? `Uploading ${progress}%...` : 'Publish Video'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Comments Modal */}
      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title="Video Comments"
        icon={MessageCircle}
        maxWidth="md"
      >
        <div className="space-y-4">
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="input flex-1"
            />
            <button type="submit" className="btn btn-primary px-3.5" aria-label="Post comment">
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="max-h-72 overflow-y-auto space-y-2.5">
            {comments.length === 0 ? (
              <p className="text-sm text-secondary-500 text-center py-6">No comments yet. Start the conversation!</p>
            ) : (
              comments.map((c) => (
                <div key={c._id} className="p-3 rounded-xl surface-muted text-sm">
                  <p className="text-xs font-semibold text-primary-500">@{c.author?.username}</p>
                  <p className="text-secondary-800 dark:text-secondary-200 mt-0.5">{c.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Reels;
