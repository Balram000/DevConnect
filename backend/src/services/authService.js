import crypto from 'crypto';
import generateToken from '../utils/generateToken.js';
import sendEmail from '../utils/sendEmail.js';

export const generateEmailVerificationToken = () => {
  const verificationToken = crypto.randomBytes(32).toString('hex');
  return verificationToken;
};

export const generateResetToken = () => {
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  return { resetToken, resetPasswordExpire };
};

export const sendVerificationEmail = async (user, verificationToken) => {
  const verificationUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
  
  const message = `
    <h1>Email Verification</h1>
    <p>Please verify your email by clicking the link below:</p>
    <a href="${verificationUrl}">Verify Email</a>
    <p>This link will expire in 24 hours.</p>
  `;

  await sendEmail({
    email: user.email,
    subject: 'CodeMandli - Email Verification',
    message: 'Please verify your email',
    html: message,
  });
};

export const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  
  const message = `
    <h1>Password Reset</h1>
    <p>You requested a password reset. Click the link below to reset your password:</p>
    <a href="${resetUrl}">Reset Password</a>
    <p>This link will expire in 10 minutes.</p>
    <p>If you did not request this, please ignore this email.</p>
  `;

  await sendEmail({
    email: user.email,
    subject: 'CodeMandli - Password Reset',
    message: 'Password reset request',
    html: message,
  });
};
