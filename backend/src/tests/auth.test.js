import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';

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

    it('should login with valid credentials and fetch /me', async () => {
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

    it('should handle forgot-password and reset-password flow', async () => {
      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'test@example.com' });

      expect(forgotRes.statusCode).toBe(200);
      const updatedUser = await User.findById(user._id);
      expect(updatedUser.resetPasswordToken).toBeTruthy();
      expect(forgotRes.body.data?.resetToken).toBeTruthy();
      expect(updatedUser.resetPasswordToken).not.toBe(forgotRes.body.data.resetToken);

      const resetRes = await request(app)
        .post(`/api/v1/auth/reset-password/${forgotRes.body.data.resetToken}`)
        .send({ password: 'newpassword123' });

      expect(resetRes.statusCode).toBe(200);

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'test@example.com', password: 'newpassword123' });

      expect(loginRes.statusCode).toBe(200);
    });
  });
});
