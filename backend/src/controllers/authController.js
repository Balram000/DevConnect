import crypto from 'crypto';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import PasswordReset from '../models/passwordReset.model.js';
import PlatformSetting from '../models/platformSetting.model.js';
import generateToken from '../utils/generateToken.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import { isEmailConfigured } from '../utils/sendEmail.js';
import { recordAdminAudit } from '../services/auditService.js';
import {
  MAX_OTP_ATTEMPTS,
  PASSWORD_RESET_PURPOSE,
  RESEND_COOLDOWN_MS,
  RESET_SESSION_EXPIRY_MS,
  generateEmailVerificationToken,
  generatePasswordResetOtp,
  hashPasswordResetOtp,
  verifyPasswordResetOtpHash,
  generateResetSessionToken,
  hashResetSessionToken,
  sendVerificationEmail,
  sendPasswordResetOtpEmail,
} from '../services/authService.js';

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const GENERIC_OTP_SENT_MESSAGE =
  'If an account with that email exists, a 6-digit verification code has been sent.';

const serializeUser = (user) => ({
  id: user._id,
  _id: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  isSuspended: user.isSuspended,
  createdAt: user.createdAt,
});

const issuePasswordResetOtp = async (email) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  // Prevent account enumeration: do nothing for unknown or suspended accounts
  if (!user || user.isSuspended) {
    return;
  }

  const now = new Date();

  // Respect 60-second resend cooldown without disclosing account state
  const activeCooldown = await PasswordReset.findOne({
    user: user._id,
    purpose: PASSWORD_RESET_PURPOSE,
    invalidatedAt: null,
    otpUsedAt: null,
    resendAvailableAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (activeCooldown) {
    return;
  }

  // Invalidate any previously issued active OTPs / reset tokens for this user and purpose
  await PasswordReset.updateMany(
    {
      user: user._id,
      purpose: PASSWORD_RESET_PURPOSE,
      invalidatedAt: null,
    },
    {
      $set: { invalidatedAt: now },
    }
  );

  const { otp, otpExpiresAt, resendAvailableAt, recordExpiresAt } = generatePasswordResetOtp();
  const otpHash = hashPasswordResetOtp(otp, user.email, PASSWORD_RESET_PURPOSE);

  const resetRecord = await PasswordReset.create({
    user: user._id,
    email: user.email,
    purpose: PASSWORD_RESET_PURPOSE,
    otpHash,
    otpExpiresAt,
    resendAvailableAt,
    expiresAt: recordExpiresAt,
  });

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Password reset email skipped: Brevo email service is not configured.');
    }
    return;
  }

  try {
    await sendPasswordResetOtpEmail(user, otp);
  } catch (error) {
    // Invalidate the undelivered OTP record and log only sanitized error details
    await PasswordReset.updateOne(
      { _id: resetRecord._id },
      { $set: { invalidatedAt: new Date() } }
    ).catch(() => {});
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Password reset email delivery failed:', error.message);
    }
  }
};

// @desc    Register new user
// @route   POST /api/v1/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { username, email, password, fullName } = req.body;

  const platformSettings = await PlatformSetting.findOne({ key: 'global' }).lean();
  if (platformSettings && platformSettings.allowNewRegistrations === false) {
    return res.status(403).json(
      new ApiResponse(403, null, 'New user registrations are temporarily disabled by the administrator.')
    );
  }

  const userExists = await User.findOne({ $or: [{ email }, { username }] });
  if (userExists) {
    return res.status(409).json(new ApiResponse(409, null, 'User already exists with this email or username'));
  }

  const user = await User.create({
    username,
    email,
    password,
  });

  const verificationToken = generateEmailVerificationToken();
  user.emailVerificationToken = hashToken(verificationToken);
  await user.save();

  if (isEmailConfigured()) {
    try {
      await sendVerificationEmail(user, verificationToken);
    } catch (error) {
      console.warn('Email sending failed (continuing without email):', error.message);
    }
  }

  await Profile.create({
    user: user._id,
    fullName: fullName?.trim() || username,
  });

  const token = generateToken(user._id, user.tokenVersion || 0);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        user: serializeUser(user),
        token,
      },
      'User registered successfully.'
    )
  );
});

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +tokenVersion');
  if (!user) {
    return res.status(401).json(new ApiResponse(401, null, 'Invalid credentials'));
  }

  if (user.isSuspended) {
    return res.status(403).json(new ApiResponse(403, null, 'Your account has been suspended. Please contact support.'));
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json(new ApiResponse(401, null, 'Invalid credentials'));
  }

  user.isOnline = true;
  user.lastSeen = new Date();
  await user.save();

  if (user.role === 'admin') {
    await recordAdminAudit({
      adminId: user._id,
      action: 'admin_login',
      targetType: 'auth',
      targetId: user._id,
      summary: `Administrator @${user.username} signed in`,
      req,
    });
  }

  const token = generateToken(user._id, user.tokenVersion || 0);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: serializeUser(user),
        token,
      },
      'Login successful'
    )
  );
});

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json(new ApiResponse(404, null, 'User not found'));
  }

  res.status(200).json(
    new ApiResponse(200, {
      user: serializeUser(user),
    })
  );
});

// @desc    Request password reset OTP
// @route   POST /api/v1/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await issuePasswordResetOtp(email);

  res.status(200).json(
    new ApiResponse(
      200,
      { resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000) },
      GENERIC_OTP_SENT_MESSAGE
    )
  );
});

// @desc    Resend password reset OTP
// @route   POST /api/v1/auth/resend-reset-otp
// @access  Public
export const resendResetOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await issuePasswordResetOtp(email);

  res.status(200).json(
    new ApiResponse(
      200,
      { resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000) },
      GENERIC_OTP_SENT_MESSAGE
    )
  );
});

// @desc    Verify password reset OTP and issue short-lived single-use reset token
// @route   POST /api/v1/auth/verify-reset-otp
// @access  Public
export const verifyResetOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const now = new Date();

  const resetRecord = await PasswordReset.findOne({
    email: normalizedEmail,
    purpose: PASSWORD_RESET_PURPOSE,
    invalidatedAt: null,
    otpUsedAt: null,
  })
    .select('+otpHash')
    .sort({ createdAt: -1 });

  if (!resetRecord) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid or expired verification code'));
  }

  if (resetRecord.otpExpiresAt <= now) {
    await PasswordReset.updateOne(
      { _id: resetRecord._id, invalidatedAt: null },
      { $set: { invalidatedAt: now } }
    );
    return res.status(400).json(new ApiResponse(400, null, 'Verification code has expired. Please request a new code.'));
  }

  if (resetRecord.otpAttempts >= MAX_OTP_ATTEMPTS) {
    await PasswordReset.updateOne(
      { _id: resetRecord._id, invalidatedAt: null },
      { $set: { invalidatedAt: now } }
    );
    return res.status(429).json(
      new ApiResponse(429, null, 'Maximum verification attempts exceeded. Please request a new code.')
    );
  }

  const isValidOtp = verifyPasswordResetOtpHash(otp, normalizedEmail, resetRecord.otpHash, PASSWORD_RESET_PURPOSE);

  if (!isValidOtp) {
    const updated = await PasswordReset.findOneAndUpdate(
      {
        _id: resetRecord._id,
        invalidatedAt: null,
        otpUsedAt: null,
        otpAttempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { otpAttempts: 1 } },
      { returnDocument: 'after' }
    );

    if (!updated || updated.otpAttempts >= MAX_OTP_ATTEMPTS) {
      await PasswordReset.updateOne(
        { _id: resetRecord._id },
        { $set: { invalidatedAt: new Date() } }
      );
      return res.status(429).json(
        new ApiResponse(429, null, 'Maximum verification attempts exceeded. Please request a new code.')
      );
    }

    const attemptsRemaining = Math.max(0, MAX_OTP_ATTEMPTS - updated.otpAttempts);
    return res.status(400).json(
      new ApiResponse(
        400,
        { attemptsRemaining },
        `Invalid verification code. ${attemptsRemaining} ${attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining.`
      )
    );
  }

  const { resetToken, resetTokenExpiresAt } = generateResetSessionToken();
  const resetTokenHash = hashResetSessionToken(resetToken);

  // Atomically consume OTP and bind short-lived reset token to prevent replay/race conditions
  const consumed = await PasswordReset.findOneAndUpdate(
    {
      _id: resetRecord._id,
      invalidatedAt: null,
      otpUsedAt: null,
      otpExpiresAt: { $gt: new Date() },
      otpAttempts: { $lt: MAX_OTP_ATTEMPTS },
    },
    {
      $set: {
        otpUsedAt: now,
        otpVerifiedAt: now,
        resetTokenHash,
        resetTokenExpiresAt,
      },
    },
    { returnDocument: 'after' }
  );

  if (!consumed) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid or expired verification code'));
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        resetToken,
        expiresInSeconds: Math.floor(RESET_SESSION_EXPIRY_MS / 1000),
      },
      'Verification code confirmed. You may now reset your password.'
    )
  );
});

// @desc    Reset password using short-lived single-use reset token
// @route   POST /api/v1/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, password } = req.body;
  const now = new Date();
  const resetTokenHash = hashResetSessionToken(resetToken);

  // Atomically claim the single-use reset authorization to prevent replay attacks
  const resetRecord = await PasswordReset.findOneAndUpdate(
    {
      resetTokenHash,
      purpose: PASSWORD_RESET_PURPOSE,
      otpVerifiedAt: { $ne: null },
      resetTokenUsedAt: null,
      invalidatedAt: null,
      resetTokenExpiresAt: { $gt: now },
    },
    {
      $set: {
        resetTokenUsedAt: now,
        invalidatedAt: now,
      },
    },
    { returnDocument: 'after' }
  );

  if (!resetRecord) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid or expired reset authorization. Please start again.'));
  }

  const user = await User.findById(resetRecord.user).select('+password +tokenVersion');
  if (!user) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid or expired reset authorization. Please start again.'));
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  // Invalidate any other pending password reset records for this user
  await PasswordReset.updateMany(
    {
      user: user._id,
      purpose: PASSWORD_RESET_PURPOSE,
      invalidatedAt: null,
    },
    {
      $set: { invalidatedAt: now },
    }
  );

  res.status(200).json(
    new ApiResponse(200, null, 'Password reset successful. Please sign in with your new password.')
  );
});

// @desc    Verify email
// @route   POST /api/v1/auth/verify-email/:token
// @access  Public
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;

  const user = await User.findOne({ emailVerificationToken: hashToken(token) });

  if (!user) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid verification token'));
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();

  res.status(200).json(new ApiResponse(200, null, 'Email verified successfully'));
});

// @desc    Change password for authenticated user
// @route   PUT /api/v1/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json(
      new ApiResponse(400, null, 'Current password and a new password (min 6 chars) are required')
    );
  }

  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  const isMatch = await user.matchPassword(currentPassword);

  if (!isMatch) {
    return res.status(401).json(new ApiResponse(401, null, 'Current password is incorrect'));
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  const token = generateToken(user._id, user.tokenVersion);

  res.status(200).json(new ApiResponse(200, { token }, 'Password updated successfully'));
});

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { isOnline: false, lastSeen: new Date() }).catch(() => {});
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});
