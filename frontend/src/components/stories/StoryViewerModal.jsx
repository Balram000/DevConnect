import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { X, ChevronLeft, ChevronRight, Eye, Trash2, Send } from 'lucide-react';
import { Avatar } from '../ui';
import { useAuth } from '../../context/AuthContext';
import api, { SOCKET_URL, getErrorMessage } from '../../utils/api';

const EMOJIS = ['🔥', '🚀', '👏', '❤️', '💡'];

const resolveMediaUrl = (url = '') => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${SOCKET_URL}${url}`;
};

const StoryViewerModal = ({ groups, initialGroupIndex, onClose, onRefresh }) => {
  const { user } = useAuth();
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [viewers, setViewers] = useState([]);
  const [showViewers, setShowViewers] = useState(false);

  const currentGroup = groups[groupIdx];
  const currentStory = currentGroup?.stories?.[storyIdx];
  const isOwner = currentStory?.author?._id === user?._id || currentGroup?.isOwn;

  useEffect(() => {
    setGroupIdx(initialGroupIndex);
    setStoryIdx(0);
    setShowViewers(false);
  }, [initialGroupIndex]);

  useEffect(() => {
    if (!currentStory?._id) return;
    api.post(`/stories/${currentStory._id}/view`).catch(() => {});
    setShowViewers(false);
    setViewers([]);
  }, [currentStory?._id]);

  if (!currentGroup || !currentStory) return null;

  const goNext = () => {
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((i) => i + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, prevGroup.stories.length - 1));
    }
  };

  const handleReact = async (emoji) => {
    try {
      await api.post(`/stories/${currentStory._id}/react`, { emoji });
      toast.success(`Reacted ${emoji}`);
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to react'));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await api.post(`/stories/${currentStory._id}/reply`, { message: replyText.trim() });
      setReplyText('');
      toast.success('Reply sent!');
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send reply'));
    }
  };

  const handleLoadViewers = async () => {
    if (showViewers) {
      setShowViewers(false);
      return;
    }
    try {
      const res = await api.get(`/stories/${currentStory._id}/viewers`);
      setViewers(res.data?.data || []);
      setShowViewers(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load viewers'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this story?')) return;
    try {
      await api.delete(`/stories/${currentStory._id}`);
      toast.success('Story deleted');
      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete story'));
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6">
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
        aria-label="Close story viewer"
      >
        <X className="w-5 h-5" />
      </button>

      <button
        onClick={goPrev}
        disabled={groupIdx === 0 && storyIdx === 0}
        className="hidden sm:flex mr-3 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
        aria-label="Previous story"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <div className="relative w-full max-w-sm h-[86vh] max-h-[760px] rounded-3xl overflow-hidden bg-[#0c0f18] border border-white/10 flex flex-col shadow-2xl">
        {/* Progress bars */}
        <div className="absolute top-3 inset-x-3 z-20 flex gap-1">
          {currentGroup.stories.map((s, idx) => (
            <div key={s._id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
              <div
                className={`h-full bg-white transition-all ${
                  idx < storyIdx ? 'w-full' : idx === storyIdx ? 'w-full' : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-7 inset-x-3 z-20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Avatar
              src={currentGroup.author?.profile?.avatar}
              name={currentGroup.author?.profile?.fullName || currentGroup.author?.username}
              size="sm"
            />
            <div className="text-white drop-shadow">
              <p className="text-xs font-semibold leading-tight">
                {currentGroup.author?.profile?.fullName || currentGroup.author?.username}
              </p>
              <p className="text-[10px] text-white/75">
                {new Date(currentStory.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
          {isOwner && (
            <button
              onClick={handleDelete}
              className="p-2 rounded-full bg-black/50 text-red-400 hover:bg-black/75"
              title="Delete story"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Media */}
        <div className="flex-1 bg-black flex items-center justify-center relative">
          {currentStory.mediaType === 'video' ? (
            <video
              src={resolveMediaUrl(currentStory.mediaUrl)}
              autoPlay
              controls
              playsInline
              onEnded={goNext}
              className="w-full h-full object-contain"
            />
          ) : (
            <img
              src={resolveMediaUrl(currentStory.mediaUrl)}
              alt={currentStory.caption || 'Story'}
              className="w-full h-full object-contain"
            />
          )}

          {/* Tap zones for mobile navigation */}
          <button
            type="button"
            onClick={goPrev}
            className="sm:hidden absolute inset-y-16 left-0 w-1/4"
            aria-label="Prev"
          />
          <button
            type="button"
            onClick={goNext}
            className="sm:hidden absolute inset-y-16 right-0 w-1/4"
            aria-label="Next"
          />
        </div>

        {/* Caption & Footer */}
        <div className="bg-gradient-to-t from-black via-black/90 to-transparent p-4 space-y-3">
          {currentStory.caption && (
            <p className="text-sm text-white/95 leading-snug">{currentStory.caption}</p>
          )}

          {isOwner ? (
            <div className="space-y-2">
              <button
                onClick={handleLoadViewers}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white"
              >
                <Eye className="w-4 h-4" /> {currentStory.viewsCount || 0} views
              </button>
              {showViewers && (
                <div className="max-h-32 overflow-y-auto rounded-xl bg-white/10 p-2 space-y-1.5">
                  {viewers.length === 0 ? (
                    <p className="text-[11px] text-white/70 text-center py-2">No viewers yet</p>
                  ) : (
                    viewers.map((v) => (
                      <div key={v._id} className="flex items-center gap-2 text-xs text-white">
                        <Avatar src={v.viewer?.profile?.avatar} name={v.viewer?.username} size="xs" />
                        <span>@{v.viewer?.username}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleReact(emoji)}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-lg flex items-center justify-center transition-transform active:scale-90"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex gap-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply to story..."
                  className="flex-1 rounded-full bg-white/10 border border-white/20 px-4 py-2 text-xs text-white placeholder:text-white/50 outline-none focus:border-primary-400"
                />
                <button
                  type="submit"
                  className="p-2 rounded-full bg-primary-600 text-white hover:bg-primary-500"
                  aria-label="Send reply"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={goNext}
        className="hidden sm:flex ml-3 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
        aria-label="Next story"
      >
        <ChevronRight className="w-6 h-6" />
      </button>
    </div>
  );
};

export default StoryViewerModal;
