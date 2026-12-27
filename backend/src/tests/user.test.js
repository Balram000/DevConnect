import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import jwt from 'jsonwebtoken';

describe('User Endpoints', () => {
  let token;
  let userId;

  beforeEach(async () => {
    const user = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
    });
    userId = user._id;
    await Profile.create({ user: user._id, fullName: 'Test User', skills: ['TypeScript'] });
    token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  });

  describe('GET /api/v1/users', () => {
    it('should get all users with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.data)).toBe(true);
      expect(res.body.data.data.length).toBe(1);
    });

    it('should filter users by skills', async () => {
      const res = await request(app)
        .get('/api/v1/users?skills=TypeScript')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.data.length).toBe(1);
    });

    it('should fail without auth token', async () => {
      const res = await request(app).get('/api/v1/users');
      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should get user by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.user.username).toBe('testuser');
    });

    it('should return 400 for invalid user ID format', async () => {
      const res = await request(app)
        .get('/api/v1/users/not-an-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(400);
    });
  });
});
