import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import PasswordReset from '../models/passwordReset.model.js';
import sendEmail from '../utils/sendEmail.js';
import {
  MAX_OTP_ATTEMPTS,
  PASSWORD_RESET_PURPOSE,
  hashPasswordResetOtp,
} from '../services/authService.js';

const extractOtpFromBrevoBody = (body) => {
  const parsed = JSON.parse(body);
  const match = String(parsed.textContent || '').match(/\b(\d{6})\b/);
  return match ? match[1] : null;
};

describe('Auth Endpoints', () => {
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user and create a profile', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123',
          fullName: 'Test User',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data).toHaveProperty('user');
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should fail with 409 for duplicate email', async () => {
      await User.create({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser2',
          email: 'test@example.com',
          password: 'password123',
        });

      expect(res.statusCode).toBe(409);
    });
  });

  describe('POST /api/v1/auth/login & /me', () => {
    let user;
    beforeEach(async () => {
      user = await User.create({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      });
    });

    it('should login with valid credentials and fetch /me without exposing sensitive fields', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('token');

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${res.body.data.token}`);

      expect(meRes.statusCode).toBe(200);
      expect(meRes.body.data.user.username).toBe('testuser');
      expect(meRes.body.data.user).not.toHaveProperty('password');
      expect(meRes.body.data.user).not.toHaveProperty('tokenVersion');
      expect(meRes.body.data.user).not.toHaveProperty('resetPasswordToken');
      expect(meRes.body.data.user).not.toHaveProperty('emailVerificationToken');
    });

    it('should fail with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toBe(401);
    });

    it('should block suspended users from logging in', async () => {
      user.isSuspended = true;
      await user.save();

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('Password Reset OTP Flow (Brevo)', () => {
    let user;
    let originalFetch;
    let capturedOtps;
    const origEnv = {};

    beforeEach(async () => {
      user = await User.create({
        username: 'resetuser',
        email: 'reset@example.com',
        password: 'OldPassword@123',
      });

      origEnv.BREVO_API_KEY = process.env.BREVO_API_KEY;
      origEnv.EMAIL_FROM = process.env.EMAIL_FROM;
      origEnv.EMAIL_FROM_NAME = process.env.EMAIL_FROM_NAME;

      process.env.BREVO_API_KEY = 'test-brevo-key';
      process.env.EMAIL_FROM = 'noreply@codemandli.com';
      process.env.EMAIL_FROM_NAME = 'CodeMandli';

      capturedOtps = [];
      originalFetch = global.fetch;
      global.fetch = jest.fn(async (_url, options) => {
        const otp = extractOtpFromBrevoBody(options.body);
        if (otp) capturedOtps.push(otp);
        return {
          ok: true,
          json: async () => ({ messageId: '<test-msg-id>' }),
        };
      });
    });

    afterEach(() => {
      global.fetch = originalFetch;
      process.env.BREVO_API_KEY = origEnv.BREVO_API_KEY;
      process.env.EMAIL_FROM = origEnv.EMAIL_FROM;
      process.env.EMAIL_FROM_NAME = origEnv.EMAIL_FROM_NAME;
    });

    it('should complete full flow: forgot -> verify OTP -> reset -> old JWT & password rejected -> new login works', async () => {
      const loginBefore = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'reset@example.com', password: 'OldPassword@123' });
      expect(loginBefore.statusCode).toBe(200);
      const oldToken = loginBefore.body.data.token;

      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'reset@example.com' });

      expect(forgotRes.statusCode).toBe(200);
      expect(forgotRes.body.data).toEqual({ resendCooldownSeconds: 60 });
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(capturedOtps).toHaveLength(1);

      const sentOtp = capturedOtps[0];
      expect(sentOtp).toMatch(/^\d{6}$/);

      // Ensure raw OTP is never stored or exposed
      const storedRecord = await PasswordReset.findOne({ user: user._id }).select('+otpHash');
      expect(storedRecord).toBeTruthy();
      expect(storedRecord.otpHash).not.toBe(sentOtp);
      expect(storedRecord.otpHash).toBe(hashPasswordResetOtp(sentOtp, 'reset@example.com', PASSWORD_RESET_PURPOSE));

      // Verify OTP
      const verifyRes = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: sentOtp });

      expect(verifyRes.statusCode).toBe(200);
      expect(verifyRes.body.data.resetToken).toMatch(/^[a-f0-9]{64}$/);
      const { resetToken } = verifyRes.body.data;

      // OTP reuse must fail
      const reuseOtpRes = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: sentOtp });
      expect(reuseOtpRes.statusCode).toBe(400);

      // Reset password
      const resetRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          resetToken,
          password: 'NewStrong@Password1',
          confirmPassword: 'NewStrong@Password1',
        });
      expect(resetRes.statusCode).toBe(200);

      // Reset token reuse must fail
      const reuseTokenRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          resetToken,
          password: 'AnotherStrong@Password2',
          confirmPassword: 'AnotherStrong@Password2',
        });
      expect(reuseTokenRes.statusCode).toBe(400);

      // Old JWT must now be invalidated
      const meWithOldToken = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${oldToken}`);
      expect(meWithOldToken.statusCode).toBe(401);

      // Old password must fail
      const oldLoginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'reset@example.com', password: 'OldPassword@123' });
      expect(oldLoginRes.statusCode).toBe(401);

      // New password must succeed
      const newLoginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'reset@example.com', password: 'NewStrong@Password1' });
      expect(newLoginRes.statusCode).toBe(200);
    });

    it('should return generic 200 for unregistered email without calling Brevo', async () => {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nobody@example.com' });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toEqual({ resendCooldownSeconds: 60 });
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should reject invalid email format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'not-an-email' });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should handle Brevo delivery failure gracefully without enumerating accounts', async () => {
      global.fetch = jest.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({ code: 'internal_error' }),
      }));

      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'reset@example.com' });

      expect(res.statusCode).toBe(200);
      const record = await PasswordReset.findOne({ user: user._id });
      expect(record.invalidatedAt).toBeTruthy();
    });

    it('should enforce 60s resend cooldown and invalidate previous OTP after cooldown', async () => {
      await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@example.com' });
      expect(capturedOtps).toHaveLength(1);
      const firstOtp = capturedOtps[0];

      // Immediate resend during cooldown should not send a second email
      const earlyResend = await request(app)
        .post('/api/v1/auth/resend-reset-otp')
        .send({ email: 'reset@example.com' });
      expect(earlyResend.statusCode).toBe(200);
      expect(global.fetch).toHaveBeenCalledTimes(1);

      // Move cooldown into the past to simulate waiting 60s
      await PasswordReset.updateMany(
        { user: user._id },
        { $set: { resendAvailableAt: new Date(Date.now() - 1000) } }
      );

      const resendRes = await request(app)
        .post('/api/v1/auth/resend-reset-otp')
        .send({ email: 'reset@example.com' });
      expect(resendRes.statusCode).toBe(200);
      expect(global.fetch).toHaveBeenCalledTimes(2);
      const secondOtp = capturedOtps[1];

      // Old OTP must be invalidated
      const oldVerify = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: firstOtp });
      expect(oldVerify.statusCode).toBe(400);

      // New OTP must succeed
      const newVerify = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: secondOtp });
      expect(newVerify.statusCode).toBe(200);
    });

    it('should reject expired OTP', async () => {
      await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@example.com' });
      const otp = capturedOtps[0];

      await PasswordReset.updateMany(
        { user: user._id },
        { $set: { otpExpiresAt: new Date(Date.now() - 1000) } }
      );

      const res = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp });
      expect(res.statusCode).toBe(400);
    });

    it('should lock out OTP after maximum incorrect attempts', async () => {
      await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@example.com' });
      const realOtp = capturedOtps[0];
      const wrongOtp = realOtp === '000000' ? '111111' : '000000';

      for (let i = 1; i < MAX_OTP_ATTEMPTS; i += 1) {
        const res = await request(app)
          .post('/api/v1/auth/verify-reset-otp')
          .send({ email: 'reset@example.com', otp: wrongOtp });
        expect(res.statusCode).toBe(400);
        expect(res.body.data.attemptsRemaining).toBe(MAX_OTP_ATTEMPTS - i);
      }

      const finalWrong = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: wrongOtp });
      expect(finalWrong.statusCode).toBe(429);

      // Even the correct OTP must now fail
      const afterLockout = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp: realOtp });
      expect(afterLockout.statusCode).toBe(400);
    });

    it('should reject OTP bound to a different email address', async () => {
      await User.create({
        username: 'otheruser',
        email: 'other@example.com',
        password: 'OtherPassword@123',
      });

      await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@example.com' });
      const otp = capturedOtps[0];

      const crossVerify = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'other@example.com', otp });
      expect(crossVerify.statusCode).toBe(400);
    });

    it('should reject weak passwords, mismatches, invalid and expired reset tokens', async () => {
      await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@example.com' });
      const otp = capturedOtps[0];

      const verifyRes = await request(app)
        .post('/api/v1/auth/verify-reset-otp')
        .send({ email: 'reset@example.com', otp });
      const { resetToken } = verifyRes.body.data;

      const weakRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({ resetToken, password: 'weak', confirmPassword: 'weak' });
      expect(weakRes.statusCode).toBe(400);

      const mismatchRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          resetToken,
          password: 'NewStrong@Password1',
          confirmPassword: 'Different@Password1',
        });
      expect(mismatchRes.statusCode).toBe(400);

      const invalidTokenRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          resetToken: 'a'.repeat(64),
          password: 'NewStrong@Password1',
          confirmPassword: 'NewStrong@Password1',
        });
      expect(invalidTokenRes.statusCode).toBe(400);

      await PasswordReset.updateMany(
        { user: user._id },
        { $set: { resetTokenExpiresAt: new Date(Date.now() - 1000) } }
      );

      const expiredTokenRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          resetToken,
          password: 'NewStrong@Password1',
          confirmPassword: 'NewStrong@Password1',
        });
      expect(expiredTokenRes.statusCode).toBe(400);
    });

    it('sendEmail should throw clearly when Brevo credentials are missing or API fails', async () => {
      delete process.env.BREVO_API_KEY;
      await expect(
        sendEmail({ email: 'reset@example.com', subject: 'Test', message: 'Hi' })
      ).rejects.toThrow(/not configured/i);

      process.env.BREVO_API_KEY = 'test-brevo-key';
      global.fetch = jest.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ code: 'unauthorized' }),
      }));
      await expect(
        sendEmail({ email: 'reset@example.com', subject: 'Test', message: 'Hi' })
      ).rejects.toThrow(/401/);
    });
  });

  describe('PUT /api/v1/auth/change-password', () => {
    it('should update password, rotate tokenVersion (invalidating old JWT), and return a valid new JWT', async () => {
      await request(app).post('/api/v1/auth/register').send({
        username: 'changepwuser',
        email: 'changepw@example.com',
        password: 'OldPassword123',
        fullName: 'Change Pw',
      });

      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'changepw@example.com',
        password: 'OldPassword123',
      });
      expect(loginRes.statusCode).toBe(200);
      const oldToken = loginRes.body.data.token;

      const changeRes = await request(app)
        .put('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${oldToken}`)
        .send({
          currentPassword: 'OldPassword123',
          newPassword: 'NewPassword123',
        });

      expect(changeRes.statusCode).toBe(200);
      const newToken = changeRes.body.data.token;
      expect(newToken).toBeDefined();
      expect(newToken).not.toBe(oldToken);

      const oldMeRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${oldToken}`);
      expect(oldMeRes.statusCode).toBe(401);

      const newMeRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${newToken}`);
      expect(newMeRes.statusCode).toBe(200);
    });
  });
});
