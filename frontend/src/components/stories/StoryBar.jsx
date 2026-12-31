import { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { Avatar } from '../ui';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import CreateStoryModal from './CreateStoryModal';
import StoryViewerModal from './StoryViewerModal';

const StoryBar = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);

  const fetchStories = useCallback(async () => {
    try {
      const res = await api.get('/stories');
      setGroups(res.data?.data || []);
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  const ownGroupIndex = groups.findIndex((g) => g.isOwn);

  return (
    <div className="card p-4">
      <div className="flex items-center gap-4 overflow-x-auto pb-1">
        {/* Add / Your Story Trigger */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => (ownGroupIndex >= 0 ? setViewerIndex(ownGroupIndex) : setCreateOpen(true))}
              className={ownGroupIndex >= 0 ? 'story-ring block' : 'p-[2px] rounded-full border-2 border-dashed border-primary-500/60 block'}
            >
              <div className="p-0.5 rounded-full bg-white dark:bg-[#111522]">
                <Avatar name={user?.username} size="md" />
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-primary-600 text-white border-2 border-white dark:border-[#111522] flex items-center justify-center hover:bg-primary-500"
              title="Add story"
              aria-label="Add story"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-[11px] font-medium text-secondary-700 dark:text-secondary-300 max-w-[68px] truncate">
            Your Story
          </span>
        </div>

        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="w-14 h-14 rounded-full skeleton" />
              <div className="w-12 h-2.5 skeleton" />
            </div>
          ))
        ) : (
          groups
            .filter((g) => !g.isOwn)
            .map((group) => {
              const idx = groups.findIndex((x) => x.author._id === group.author._id);
              const name = group.author?.profile?.fullName || group.author?.username;
              return (
                <button
                  key={group.author._id}
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  className="flex flex-col items-center gap-1.5 shrink-0 group"
                >
                  <div className={group.hasUnseen ? 'story-ring' : 'story-ring-seen'}>
                    <div className="p-0.5 rounded-full bg-white dark:bg-[#111522]">
                      <Avatar src={group.author?.profile?.avatar} name={name} size="md" />
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-secondary-700 dark:text-secondary-300 max-w-[68px] truncate group-hover:text-primary-500">
                    {group.author?.username}
                  </span>
                </button>
              );
            })
        )}

        {!loading && groups.filter((g) => !g.isOwn).length === 0 && (
          <div className="pl-2 text-xs text-secondary-500 dark:text-secondary-400">
            Share a 24-hour snapshot of what you&apos;re building today!
          </div>
        )}
      </div>

      <CreateStoryModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchStories}
      />

      {viewerIndex !== null && (
        <StoryViewerModal
          groups={groups}
          initialGroupIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onRefresh={fetchStories}
        />
      )}
    </div>
  );
};

export default StoryBar;
