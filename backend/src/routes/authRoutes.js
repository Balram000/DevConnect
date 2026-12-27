import express from 'express';
import { authLimiter } from '../middleware/rateLimiter.js';
import {
  register,
  login,
  getMe,
  forgotPassword,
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
  validateResetPassword,
} from '../validators/authValidator.js';
import { validateChangePassword } from '../validators/commonValidator.js';

const router = express.Router();

const applyAuthLimiter = process.env.NODE_ENV === 'test' ? (req, res, next) => next() : authLimiter;

// Public routes with rate limiting
router.post('/register', applyAuthLimiter, validateRegister, register);
router.post('/login', applyAuthLimiter, validateLogin, login);
router.post('/forgot-password', applyAuthLimiter, validateForgotPassword, forgotPassword);
router.post('/reset-password/:token', applyAuthLimiter, validateResetPassword, resetPassword);
router.post('/verify-email/:token', verifyEmail);
router.get('/verify-email/:token', verifyEmail);

// Protected routes
router.get('/me', protect, getMe);
router.put('/change-password', protect, validateChangePassword, changePassword);
router.post('/logout', protect, logout);

export default router;
