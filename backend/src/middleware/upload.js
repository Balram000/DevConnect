import multer from 'multer';
import path from 'path';

const storage = multer.memoryStorage();

const ALLOWED_EXTENSIONS = /\.(jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|md)$/i;
const ALLOWED_MIMETYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
]);

const ALLOWED_VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v)$/i;
const ALLOWED_VIDEO_MIMETYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
]);

const ALLOWED_MEDIA_EXTENSIONS = /\.(jpeg|jpg|png|gif|webp|mp4|webm|mov|m4v)$/i;
const ALLOWED_MEDIA_MIMETYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  ...ALLOWED_VIDEO_MIMETYPES,
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isValidExt = ALLOWED_EXTENSIONS.test(ext);
  const isValidMime = ALLOWED_MIMETYPES.has(file.mimetype);

  if (isValidExt && isValidMime) {
    return cb(null, true);
  }
  const error = new Error('Invalid file type. Only images (JPG, PNG, GIF, WEBP) and documents (PDF, DOC, DOCX, TXT, MD) are allowed.');
  error.statusCode = 400;
  return cb(error);
};

const videoFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_VIDEO_EXTENSIONS.test(ext) && ALLOWED_VIDEO_MIMETYPES.has(file.mimetype)) {
    return cb(null, true);
  }
  const error = new Error('Invalid video type. Only MP4, WEBM, MOV, and M4V videos are allowed.');
  error.statusCode = 400;
  return cb(error);
};

const mediaFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MEDIA_EXTENSIONS.test(ext) && ALLOWED_MEDIA_MIMETYPES.has(file.mimetype)) {
    return cb(null, true);
  }
  const error = new Error('Invalid media type. Only images (JPG, PNG, GIF, WEBP) and videos (MP4, WEBM, MOV, M4V) are allowed.');
  error.statusCode = 400;
  return cb(error);
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

export const videoUpload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max video size
  fileFilter: videoFileFilter,
});

export const storyMediaUpload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 }, // 30 MB max story media size
  fileFilter: mediaFileFilter,
});

export const uploadSingle = upload.single('file');
export const uploadMultiple = upload.array('files', 5);
export const uploadVideoSingle = videoUpload.single('file');
export const uploadStoryMediaSingle = storyMediaUpload.single('file');
