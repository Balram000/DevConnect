import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import cloudinary from '../config/cloudinary.js';
import Upload from '../models/upload.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const UPLOAD_DIR = path.resolve('uploads');

const isCloudinaryConfigured = () => {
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

const uploadBufferToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'codemandli', resource_type: 'auto' },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
          mimeType: file.mimetype,
        });
      }
    );
    stream.end(file.buffer);
  });

const saveBufferLocally = async (file) => {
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
    storage: useCloudinary ? 'cloudinary' : 'local',
  });

  res.status(200).json(new ApiResponse(200, uploaded, 'File uploaded successfully'));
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

  if (isCloudinaryConfigured() && !safeName.includes('.')) {
    await cloudinary.uploader.destroy(publicId);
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
      storage: useCloudinary ? 'cloudinary' : 'local',
    }))
  );

  res.status(200).json(new ApiResponse(200, uploadedFiles, 'Files uploaded successfully'));
});
