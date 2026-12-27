import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import Post from '../models/post.model.js';
import jwt from 'jsonwebtoken';

describe('Post & Comment Endpoints', () => {
  let token;
  let otherToken;
  let userId;

  beforeEach(async () => {
    const user = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
    });
    const otherUser = await User.create({
      username: 'otheruser',
      email: 'other@example.com',
      password: 'password123',
    });
    userId = user._id;
    token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    otherToken = jwt.sign({ id: otherUser._id }, process.env.JWT_SECRET);
  });

  describe('POST /api/v1/posts', () => {
    it('should create, edit, like, comment, reply, and delete a post', async () => {
      const createRes = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({ content: 'Initial technical post' });

      expect(createRes.statusCode).toBe(201);
      const postId = createRes.body.data._id;

      // Another user cannot edit
      const forbidEdit = await request(app)
        .put(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ content: 'Hacked' });
      expect(forbidEdit.statusCode).toBe(403);

      // Owner can edit
      const editRes = await request(app)
        .put(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ content: 'Updated technical post' });
      expect(editRes.statusCode).toBe(200);
      expect(editRes.body.data.content).toBe('Updated technical post');

      // Like post
      const likeRes = await request(app)
        .post(`/api/v1/posts/${postId}/like`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(likeRes.statusCode).toBe(200);
      expect(likeRes.body.data.likes.length).toBe(1);

      // Comment on post
      const commentRes = await request(app)
        .post(`/api/v1/comments/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ content: 'Great post!' });
      expect(commentRes.statusCode).toBe(201);

      // Reply to comment
      const replyRes = await request(app)
        .post(`/api/v1/comments/${commentRes.body.data._id}/reply`)
        .set('Authorization', `Bearer ${token}`)
        .send({ content: 'Thanks!' });
      expect(replyRes.statusCode).toBe(201);

      // Delete post
      const delRes = await request(app)
        .delete(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.statusCode).toBe(200);
    });

    it('should fail without auth token', async () => {
      const res = await request(app)
        .post('/api/v1/posts')
        .send({ content: 'Unauthorized post' });

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/v1/posts', () => {
    beforeEach(async () => {
      await Post.create({ author: userId, content: 'Node.js architecture tips' });
    });

    it('should get paginated posts', async () => {
      const res = await request(app)
        .get('/api/v1/posts')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.data)).toBe(true);
      expect(res.body.data.data.length).toBe(1);
    });
  });
});
