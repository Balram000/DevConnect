import crypto from 'crypto';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import generateToken from '../utils/generateToken.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import {
  generateEmailVerificationToken,
  generateResetToken,
  sendVerificationEmail,
  sendPasswordResetEmail,
} from '../services/authService.js';

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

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

// @desc    Register new user
// @route   POST /api/v1/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { username, email, password, fullName } = req.body;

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

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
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

  const token = generateToken(user._id);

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

  const user = await User.findOne({ email }).select('+password');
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

  const token = generateToken(user._id);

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

// @desc    Forgot password
// @route   POST /api/v1/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(200).json(
      new ApiResponse(200, null, 'If an account with that email exists, password reset instructions have been sent.')
    );
  }

  const { resetToken, resetPasswordExpire } = generateResetToken();
  user.resetPasswordToken = hashToken(resetToken);
  user.resetPasswordExpire = resetPasswordExpire;
  await user.save();

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      await sendPasswordResetEmail(user, resetToken);
    } catch (error) {
      console.warn('Password reset email failed:', error.message);
    }
  } else if (process.env.NODE_ENV === 'development') {
    console.log(`[DEV] Password reset token for ${user.email}: ${resetToken}`);
  }

  const exposeResetToken =
    ['development', 'test'].includes(process.env.NODE_ENV) && !process.env.EMAIL_USER;

  res.status(200).json(
    new ApiResponse(
      200,
      exposeResetToken ? { resetToken } : null,
      'If an account with that email exists, password reset instructions have been sent.'
    )
  );
});

// @desc    Reset password
// @route   POST /api/v1/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid or expired reset token'));
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.status(200).json(new ApiResponse(200, null, 'Password reset successful'));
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

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.matchPassword(currentPassword);

  if (!isMatch) {
    return res.status(401).json(new ApiResponse(401, null, 'Current password is incorrect'));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json(new ApiResponse(200, null, 'Password updated successfully'));
});

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { isOnline: false, lastSeen: new Date() }).catch(() => {});
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});
