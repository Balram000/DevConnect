import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Download, ArrowRight, Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { SOCKET_URL, downloadMediaFile } from '../../utils/api';

const resolveUrl = (url = '') => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${SOCKET_URL}${url}`);

const ShortVideosStrip = ({ section = 'all', authorId = '', title = 'Short Videos Spotlight', limit = 3 }) => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = { limit, page: 1 };
        if (authorId) params.author = authorId;
        else if (section && section !== 'all') params.section = section;

        const res = await api.get('/videos', { params });
        let items = res.data?.data?.data || [];

        if (items.length === 0 && !authorId && section && section !== 'all') {
          const fallback = await api.get('/videos', { params: { limit, page: 1 } });
          items = fallback.data?.data?.data || [];
        }

        if (active) setVideos(items);
      } catch {
        if (active) setVideos([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [section, authorId, limit]);

  const handleDownload = async (video) => {
    toast.success('Downloading video...');
    await downloadMediaFile(video.videoUrl, `codemandli-reel-${video._id.slice(-6)}`);
  };

  if (loading || videos.length === 0) return null;

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/60">
            <Film className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-secondary-900 dark:text-white">{title}</h2>
            <p className="text-xs text-secondary-500 dark:text-secondary-400">
              Quick developer demos & highlights
            </p>
          </div>
        </div>
        <Link
          to={section && section !== 'all' ? `/reels?section=${section}` : '/reels'}
          className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
        >
          View All <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map((v) => (
          <div
            key={v._id}
            className="rounded-2xl overflow-hidden border border-secondary-200 dark:border-white/[0.08] bg-secondary-50 dark:bg-[#0d111b] flex flex-col"
          >
            <div className="bg-black">
              <video
                src={resolveUrl(v.videoUrl)}
                poster={v.thumbnailUrl ? resolveUrl(v.thumbnailUrl) : undefined}
                controls
                muted
                playsInline
                preload="metadata"
                className="w-full h-40 object-contain"
              />
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-secondary-900 dark:text-white truncate">
                  {v.caption || 'Developer Short Video'}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-secondary-500 dark:text-secondary-400 mt-0.5">
                  <span>@{v.author?.username}</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Heart className="w-3 h-3" /> {v.likes?.length || 0}
                  </span>
                  {v.section && v.section !== 'general' && (
                    <span className="badge badge-primary text-[10px] py-0 px-1.5 capitalize">
                      {v.section}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownload(v)}
                className="p-2 rounded-lg text-secondary-600 dark:text-secondary-300 hover:bg-secondary-200/70 dark:hover:bg-white/[0.08] transition-colors shrink-0"
                title="Download video"
                aria-label="Download short video"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShortVideosStrip;
