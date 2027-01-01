import express from 'express';
import { authLimiter, otpRequestLimiter, otpVerifyLimiter } from '../middleware/rateLimiter.js';
import {
  register,
  login,
  getMe,
  forgotPassword,
  resendResetOtp,
  verifyResetOtp,
  resetPassword,
  verifyEmail,
  changePassword,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResendResetOtp,
  validateVerifyResetOtp,
  validateResetPassword,
} from '../validators/authValidator.js';
import { validateChangePassword } from '../validators/commonValidator.js';

const router = express.Router();

const passThrough = (req, res, next) => next();
const applyAuthLimiter = process.env.NODE_ENV === 'test' ? passThrough : authLimiter;
const applyOtpRequestLimiter = process.env.NODE_ENV === 'test' ? passThrough : otpRequestLimiter;
const applyOtpVerifyLimiter = process.env.NODE_ENV === 'test' ? passThrough : otpVerifyLimiter;

// Public routes with rate limiting
router.post('/register', applyAuthLimiter, validateRegister, register);
router.post('/login', applyAuthLimiter, validateLogin, login);
router.post('/forgot-password', applyOtpRequestLimiter, validateForgotPassword, forgotPassword);
router.post('/resend-reset-otp', applyOtpRequestLimiter, validateResendResetOtp, resendResetOtp);
router.post('/verify-reset-otp', applyOtpVerifyLimiter, validateVerifyResetOtp, verifyResetOtp);
router.post('/reset-password', applyOtpVerifyLimiter, validateResetPassword, resetPassword);
router.post('/verify-email/:token', verifyEmail);
router.get('/verify-email/:token', verifyEmail);

// Protected routes
router.get('/me', protect, getMe);
router.put('/change-password', protect, validateChangePassword, changePassword);
router.post('/logout', protect, logout);

export default router;
