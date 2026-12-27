import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import jwt from 'jsonwebtoken';

describe('Chat, Notifications, Uploads & Admin Endpoints', () => {
  let userToken;
  let adminToken;
  let user1;
  let user2;

  beforeEach(async () => {
    user1 = await User.create({ username: 'dev1', email: 'dev1@example.com', password: 'password123' });
    user2 = await User.create({ username: 'dev2', email: 'dev2@example.com', password: 'password123' });
    const adminUser = await User.create({
      username: 'adminuser',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
    });
    userToken = jwt.sign({ id: user1._id }, process.env.JWT_SECRET);
    adminToken = jwt.sign({ id: adminUser._id }, process.env.JWT_SECRET);
  });

  it('should create conversation, send message, persist history, and create notification', async () => {
    const convRes = await request(app)
      .post('/api/v1/chat/conversations')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ participantIds: [user2._id], isGroup: false });

    expect(convRes.statusCode).toBe(201);
    const convId = convRes.body.data._id;

    const msgRes = await request(app)
      .post(`/api/v1/chat/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ content: 'Hello dev2!' });

    expect(msgRes.statusCode).toBe(201);
    expect(msgRes.body.data.content).toBe('Hello dev2!');

    const histRes = await request(app)
      .get(`/api/v1/chat/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(histRes.statusCode).toBe(200);
    expect(histRes.body.data.messages.length).toBe(1);

    // Check notification for user2
    const token2 = jwt.sign({ id: user2._id }, process.env.JWT_SECRET);
    const unreadRes = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${token2}`);
    expect(unreadRes.statusCode).toBe(200);
    expect(unreadRes.body.data.count).toBe(1);

    // Mark all read
    const readAllRes = await request(app)
      .put('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${token2}`);
    expect(readAllRes.statusCode).toBe(200);
  });

  it('should enforce admin RBAC, support reports, and suspend/activate users', async () => {
    // Non-admin blocked
    const forbidRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbidRes.statusCode).toBe(403);

    // Submit report as regular user
    const reportRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reportedUser: user2._id, reason: 'Spam behavior' });
    expect(reportRes.statusCode).toBe(201);

    // Admin fetches stats & users & resolves report
    const statsRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.totalUsers).toBe(2);
    expect(statsRes.body.data.totalReports).toBe(1);

    const suspendRes = await request(app)
      .put(`/api/v1/admin/users/${user2._id}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(suspendRes.statusCode).toBe(200);

    const resolveRes = await request(app)
      .put(`/api/v1/admin/reports/${reportRes.body.data._id}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
  });

  it('should upload an image file locally when Cloudinary is not configured', async () => {
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const res = await request(app)
      .post('/api/v1/upload/image')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('file', pngBuffer, { filename: 'pixel.png', contentType: 'image/png' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.url).toMatch(/^\/uploads\/.+\.png$/);

    // Delete uploaded file cleanup
    const delRes = await request(app)
      .delete(`/api/v1/upload/image/${res.body.data.publicId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(delRes.statusCode).toBe(200);
  });
});
