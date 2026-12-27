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

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

export const uploadSingle = upload.single('file');
export const uploadMultiple = upload.array('files', 5);
