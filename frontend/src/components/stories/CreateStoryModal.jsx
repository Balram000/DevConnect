import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { Upload, X, Image, Film } from 'lucide-react';
import { Modal } from '../ui';
import api, { uploadMediaFile, getErrorMessage } from '../../utils/api';

const CreateStoryModal = ({ open, onClose, onCreated }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [caption, setCaption] = useState('');
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview('');
    setMediaType('image');
    setCaption('');
    setProgress(0);
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    reset();
    onClose();
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const isVideo = selected.type.startsWith('video/');
    if (!selected.type.startsWith('image/') && !isVideo) {
      toast.error('Select an image (JPG, PNG, WEBP) or video (MP4, WEBM, MOV).');
      return;
    }
    if (selected.size > 30 * 1024 * 1024) {
      toast.error('Story media must be under 30 MB.');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setMediaType(isVideo ? 'video' : 'image');
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please pick an image or video first.');
      return;
    }
    setSubmitting(true);
    setProgress(5);
    try {
      const uploaded = await uploadMediaFile(file, (p) => setProgress(p));
      const res = await api.post('/stories', {
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId || '',
        mediaType: uploaded.resourceType === 'video' ? 'video' : mediaType,
        caption: caption.trim(),
        duration: uploaded.duration ? Math.min(60, Math.max(1, Math.round(uploaded.duration))) : undefined,
      });
      toast.success('Story published!');
      if (onCreated) onCreated(res.data.data);
      reset();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to publish story'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Create Developer Story" icon={Upload} maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {preview ? (
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-[9/12] max-h-80 mx-auto flex items-center justify-center">
            {mediaType === 'video' ? (
              <video src={preview} controls className="w-full h-full object-contain" />
            ) : (
              <img src={preview} alt="Story preview" className="w-full h-full object-contain" />
            )}
            {!submitting && (
              <button
                type="button"
                onClick={reset}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black"
                aria-label="Remove media"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full py-12 px-4 rounded-2xl border-2 border-dashed border-secondary-300 dark:border-white/15 hover:border-primary-500 bg-secondary-50 dark:bg-white/[0.03] flex flex-col items-center justify-center gap-2 transition-colors"
          >
            <div className="flex items-center gap-2 text-primary-500">
              <Image className="w-6 h-6" />
              <Film className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-secondary-800 dark:text-white">Upload Image or Short Video</p>
            <p className="text-xs text-secondary-500">Expires automatically after 24 hours • Max 30 MB</p>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          onChange={handleFileChange}
          className="hidden"
        />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-secondary-500 mb-1.5">
            Caption (optional)
          </label>
          <input
            maxLength={300}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Share a quick build update, bug fix, or launch snippet..."
            className="input"
          />
        </div>

        {submitting && (
          <div className="space-y-1">
            <div className="w-full h-2 rounded-full bg-secondary-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-primary-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-secondary-500 text-right">{progress}% uploaded</p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={handleClose} disabled={submitting} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={!file || submitting} className="btn btn-primary">
            {submitting ? 'Publishing...' : 'Publish Story'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateStoryModal;
