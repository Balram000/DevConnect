import mongoose from 'mongoose';

const uploadSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    publicId: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      trim: true,
      default: '',
    },
    storage: {
      type: String,
      enum: ['cloudinary', 'local'],
      default: 'local',
    },
  },
  {
    timestamps: true,
  }
);

uploadSchema.index({ publicId: 1 });
uploadSchema.index({ owner: 1, createdAt: -1 });

const Upload = mongoose.model('Upload', uploadSchema);
export default Upload;
