import mongoose from 'mongoose';

const passwordResetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['password_reset'],
      default: 'password_reset',
      required: true,
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      required: true,
    },
    otpAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    otpVerifiedAt: {
      type: Date,
      default: null,
    },
    otpUsedAt: {
      type: Date,
      default: null,
    },
    resendAvailableAt: {
      type: Date,
      required: true,
    },
    resetTokenHash: {
      type: String,
      default: null,
      select: false,
      index: { sparse: true },
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
    },
    resetTokenUsedAt: {
      type: Date,
      default: null,
    },
    invalidatedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for active OTP lookups bound to email and purpose
passwordResetSchema.index({ email: 1, purpose: 1, createdAt: -1 });
passwordResetSchema.index({ user: 1, purpose: 1, invalidatedAt: 1 });

// Automatically remove expired password reset records
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PasswordReset = mongoose.model('PasswordReset', passwordResetSchema);

export default PasswordReset;
