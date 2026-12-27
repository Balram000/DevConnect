import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import jwt from 'jsonwebtoken';

describe('Profile Endpoints', () => {
  let token;
  let userId;

  beforeEach(async () => {
    const user = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
    });
    userId = user._id;
    token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  });

  describe('GET /api/v1/profiles/me', () => {
    it('should get my profile', async () => {
      await Profile.create({
        user: userId,
        fullName: 'Test User',
        bio: 'Test bio',
      });

      const res = await request(app)
        .get('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.fullName).toBe('Test User');
    });
  });

  describe('PUT /api/v1/profiles/me', () => {
    it('should update profile including skills and empty optional URLs', async () => {
      const res = await request(app)
        .put('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${token}`)
        .send({
          fullName: 'Updated Name',
          bio: 'Updated bio',
          location: 'Remote',
          skills: ['React', 'Node.js'],
          githubUrl: 'https://github.com/testuser',
          linkedinUrl: '',
          portfolioUrl: '',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.fullName).toBe('Updated Name');
      expect(res.body.data.skills).toEqual(['React', 'Node.js']);
      expect(res.body.data.githubUrl).toBe('https://github.com/testuser');
    });
  });

  describe('GET /api/v1/profiles/:userId', () => {
    it('should increment profile views when viewed by another user', async () => {
      const other = await User.create({
        username: 'otherdev',
        email: 'other@example.com',
        password: 'password123',
      });
      await Profile.create({ user: other._id, fullName: 'Other Dev' });

      const res = await request(app)
        .get(`/api/v1/profiles/${other._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.profileViews).toBe(1);
    });
  });
});
