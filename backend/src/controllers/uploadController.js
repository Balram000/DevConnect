import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import cloudinary from '../config/cloudinary.js';
import Upload from '../models/upload.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const UPLOAD_DIR = path.resolve('uploads');

export const isCloudinaryConfigured = () => {
  const name = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return Boolean(
    name &&
      key &&
      secret &&
      !name.startsWith('your_') &&
      !key.startsWith('your_') &&
      !secret.startsWith('your_')
  );
};

const detectResourceType = (mimeType = '') => {
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('image/')) return 'image';
  return 'raw';
};

export const uploadBufferToCloudinary = (file, options = {}) =>
  new Promise((resolve, reject) => {
    const resourceType = options.resourceType || 'auto';
    const folder = options.folder || 'codemandli';
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        const resolvedType =
          result.resource_type === 'video'
            ? 'video'
            : result.resource_type === 'image'
            ? 'image'
            : 'raw';
        const thumbnailUrl =
          resolvedType === 'video'
            ? result.secure_url.replace(/\.[a-z0-9]+$/i, '.jpg')
            : '';
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
          mimeType: file.mimetype,
          resourceType: resolvedType,
          bytes: result.bytes || file.size || 0,
          duration: Number(result.duration || 0),
          thumbnailUrl,
        });
      }
    );
    stream.end(file.buffer);
  });

export const saveBufferLocally = async (file) => {
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`;
  const filePath = path.join(UPLOAD_DIR, filename);
  await fs.promises.writeFile(filePath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    resourceType: detectResourceType(file.mimetype),
    bytes: file.size || file.buffer?.length || 0,
    duration: 0,
    thumbnailUrl: '',
  };
};

// @desc    Upload single image or document
// @route   POST /api/v1/upload/image
// @access  Private
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, 'No file uploaded'));
  }

  const useCloudinary = isCloudinaryConfigured();
  const uploaded = useCloudinary
    ? await uploadBufferToCloudinary(req.file)
    : await saveBufferLocally(req.file);

  await Upload.create({
    owner: req.user._id,
    publicId: uploaded.publicId,
    url: uploaded.url,
    mimeType: uploaded.mimeType || '',
    resourceType: uploaded.resourceType || detectResourceType(uploaded.mimeType),
    bytes: uploaded.bytes || 0,
    duration: uploaded.duration || 0,
    storage: useCloudinary ? 'cloudinary' : 'local',
  });

  res.status(200).json(new ApiResponse(200, uploaded, 'File uploaded successfully'));
});

// @desc    Upload single video (posts / reels)
// @route   POST /api/v1/upload/video
// @access  Private
export const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, 'No video file uploaded'));
  }

  const useCloudinary = isCloudinaryConfigured();
  const uploaded = useCloudinary
    ? await uploadBufferToCloudinary(req.file, { folder: 'devconnect/videos', resourceType: 'video' })
    : await saveBufferLocally(req.file);

  await Upload.create({
    owner: req.user._id,
    publicId: uploaded.publicId,
    url: uploaded.url,
    mimeType: uploaded.mimeType || '',
    resourceType: 'video',
    bytes: uploaded.bytes || 0,
    duration: uploaded.duration || 0,
    storage: useCloudinary ? 'cloudinary' : 'local',
  });

  res.status(200).json(new ApiResponse(200, uploaded, 'Video uploaded successfully'));
});

// @desc    Upload story media (image or short video)
// @route   POST /api/v1/upload/media
// @access  Private
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, 'No media file uploaded'));
  }

  const resourceType = detectResourceType(req.file.mimetype);
  const useCloudinary = isCloudinaryConfigured();
  const uploaded = useCloudinary
    ? await uploadBufferToCloudinary(req.file, {
        folder: 'devconnect/stories',
        resourceType: resourceType === 'video' ? 'video' : 'image',
      })
    : await saveBufferLocally(req.file);

  await Upload.create({
    owner: req.user._id,
    publicId: uploaded.publicId,
    url: uploaded.url,
    mimeType: uploaded.mimeType || '',
    resourceType: uploaded.resourceType || resourceType,
    bytes: uploaded.bytes || 0,
    duration: uploaded.duration || 0,
    storage: useCloudinary ? 'cloudinary' : 'local',
  });

  res.status(200).json(new ApiResponse(200, uploaded, 'Media uploaded successfully'));
});

// @desc    Delete uploaded file
// @route   DELETE /api/v1/upload/image/:publicId
// @access  Private
export const deleteImage = asyncHandler(async (req, res) => {
  const { publicId } = req.params;
  const safeName = path.basename(publicId);

  const uploadRecord = await Upload.findOne({ publicId });
  if (!uploadRecord && !safeName) {
    return res.status(404).json(new ApiResponse(404, null, 'Uploaded file not found'));
  }
  if (
    uploadRecord &&
    uploadRecord.owner.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to delete this file'));
  }
  if (!uploadRecord && req.user.role !== 'admin') {
    return res.status(403).json(new ApiResponse(403, null, 'Not authorized to delete this file'));
  }

  const storedOnCloudinary = uploadRecord
    ? uploadRecord.storage === 'cloudinary'
    : isCloudinaryConfigured() && !safeName.includes('.');

  if (storedOnCloudinary && isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: uploadRecord?.resourceType || 'image',
    });
  } else {
    const localPath = path.join(UPLOAD_DIR, safeName);
    if (fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath);
    }
  }

  if (uploadRecord) {
    await uploadRecord.deleteOne();
  }

  res.status(200).json(new ApiResponse(200, null, 'File deleted successfully'));
});

// @desc    Upload multiple images or documents
// @route   POST /api/v1/upload/images
// @access  Private
export const uploadMultipleImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json(new ApiResponse(400, null, 'No files uploaded'));
  }

  const useCloudinary = isCloudinaryConfigured();
  const uploader = useCloudinary ? uploadBufferToCloudinary : saveBufferLocally;
  const uploadedFiles = await Promise.all(req.files.map((file) => uploader(file)));

  await Upload.insertMany(
    uploadedFiles.map((file) => ({
      owner: req.user._id,
      publicId: file.publicId,
      url: file.url,
      mimeType: file.mimeType || '',
      resourceType: file.resourceType || detectResourceType(file.mimeType),
      bytes: file.bytes || 0,
      duration: file.duration || 0,
      storage: useCloudinary ? 'cloudinary' : 'local',
    }))
  );

  res.status(200).json(new ApiResponse(200, uploadedFiles, 'Files uploaded successfully'));
});
