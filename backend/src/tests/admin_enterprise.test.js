import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import Post from '../models/post.model.js';
import Project from '../models/project.model.js';
import Comment from '../models/comment.model.js';
import AuditLog from '../models/auditLog.model.js';

describe('Enterprise Admin SaaS Dashboard APIs, RBAC & Audit Logs', () => {
  let adminUser;
  let adminToken;
  let devUser;
  let devToken;

  beforeEach(async () => {
    adminUser = await User.create({
      username: 'sys_admin',
      email: 'sys_admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    await Profile.create({ user: adminUser._id, fullName: 'System Admin' });

    devUser = await User.create({
      username: 'regular_dev',
      email: 'regular_dev@example.com',
      password: 'Password123!',
      role: 'user',
    });
    await Profile.create({ user: devUser._id, fullName: 'Regular Developer' });

    adminToken = jwt.sign({ id: adminUser._id, tv: 0 }, process.env.JWT_SECRET);
    devToken = jwt.sign({ id: devUser._id, tv: 0 }, process.env.JWT_SECRET);
  });

  it('rejects unauthenticated (401) and non-admin (403) requests across admin endpoints and prevents register role escalation', async () => {
    const unauth = await request(app).get('/api/v1/admin/stats');
    expect(unauth.statusCode).toBe(401);

    const endpoints = [
      '/api/v1/admin/stats',
      '/api/v1/admin/users',
      '/api/v1/admin/posts',
      '/api/v1/admin/projects',
      '/api/v1/admin/comments',
      '/api/v1/admin/reports',
      '/api/v1/admin/roles',
      '/api/v1/admin/audit-logs',
      '/api/v1/admin/settings',
    ];

    for (const ep of endpoints) {
      const res = await request(app).get(ep).set('Authorization', `Bearer ${devToken}`);
      expect(res.statusCode).toBe(403);
    }

    const regRes = await request(app).post('/api/v1/auth/register').send({
      username: 'hacker_dev',
      email: 'hacker_dev@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.data.user.role).toBe('user');
  });

  it('logs admin login, protects the last active admin from demotion, and records role updates', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'sys_admin@example.com',
      password: 'Password123!',
    });
    expect(loginRes.statusCode).toBe(200);

    const loginAudit = await AuditLog.findOne({ admin: adminUser._id, action: 'admin_login' });
    expect(loginAudit).toBeTruthy();

    // Cannot demote sole active admin
    const soleDemote = await request(app)
      .put(`/api/v1/admin/users/${adminUser._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'user' });
    expect(soleDemote.statusCode).toBe(400);

    // Promote devUser -> admin, then demote back -> user
    const promoteRes = await request(app)
      .put(`/api/v1/admin/users/${devUser._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });
    expect(promoteRes.statusCode).toBe(200);
    expect(promoteRes.body.data.role).toBe('admin');

    const demoteRes = await request(app)
      .put(`/api/v1/admin/users/${devUser._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'user' });
    expect(demoteRes.statusCode).toBe(200);
    expect(demoteRes.body.data.role).toBe('user');

    const logsRes = await request(app)
      .get('/api/v1/admin/audit-logs?action=user_role_change')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.statusCode).toBe(200);
    expect(logsRes.body.data.logs.length).toBe(2);
  });

  it('supports user details drawer endpoint, suspend/activate token invalidation, and filtering', async () => {
    const detailsRes = await request(app)
      .get(`/api/v1/admin/users/${devUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.data.user.username).toBe('regular_dev');

    const suspendRes = await request(app)
      .put(`/api/v1/admin/users/${devUser._id}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Spam violations' });
    expect(suspendRes.statusCode).toBe(200);

    // Existing JWT for suspended user is rejected
    const blockedReq = await request(app)
      .get('/api/v1/posts')
      .set('Authorization', `Bearer ${devToken}`);
    expect(blockedReq.statusCode).toBe(403);

    const searchSusp = await request(app)
      .get('/api/v1/admin/users?status=suspended&search=Regular')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(searchSusp.statusCode).toBe(200);
    expect(searchSusp.body.data.users.length).toBe(1);

    const activateRes = await request(app)
      .put(`/api/v1/admin/users/${devUser._id}/activate`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(activateRes.statusCode).toBe(200);
  });

  it('supports soft remove and restore moderation on posts, projects, and comments', async () => {
    const post = await Post.create({ author: devUser._id, content: 'Moderated post sample' });
    const project = await Project.create({
      owner: devUser._id,
      title: 'Moderated Project',
      description: 'Testing soft removal and restore flow',
      category: 'Web Development',
      members: [devUser._id],
    });
    const comment = await Comment.create({
      post: post._id,
      author: devUser._id,
      content: 'Moderated comment body',
    });

    // Soft-remove post -> hidden from public /posts/:id
    await request(app)
      .put(`/api/v1/admin/posts/${post._id}/remove`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Policy review' })
      .expect(200);
    await request(app)
      .get(`/api/v1/posts/${post._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .expect(404);

    // Restore post -> visible again
    await request(app)
      .put(`/api/v1/admin/posts/${post._id}/restore`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app)
      .get(`/api/v1/posts/${post._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .expect(200);

    // Soft-remove & restore project
    await request(app)
      .put(`/api/v1/admin/projects/${project._id}/remove`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app)
      .get(`/api/v1/projects/${project._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .expect(404);
    await request(app)
      .put(`/api/v1/admin/projects/${project._id}/restore`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Soft-remove & restore comment
    await request(app)
      .put(`/api/v1/admin/comments/${comment._id}/remove`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app)
      .get(`/api/v1/comments/${comment._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .expect(404);
    await request(app)
      .put(`/api/v1/admin/comments/${comment._id}/restore`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('tracks report categories, under_review workflow, moderationNotes, and platform settings validation', async () => {
    const post = await Post.create({ author: devUser._id, content: 'Reported post content' });

    const repRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        reportedPost: post._id,
        category: 'spam',
        reason: 'Unsolicited promotion',
        description: 'Repeated promotional links',
      });
    expect(repRes.statusCode).toBe(201);
    const reportId = repRes.body.data._id;

    const reviewRes = await request(app)
      .put(`/api/v1/admin/reports/${reportId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationNotes: 'Investigating context' });
    expect(reviewRes.statusCode).toBe(200);
    expect(reviewRes.body.data.status).toBe('under_review');

    const resolveRes = await request(app)
      .put(`/api/v1/admin/reports/${reportId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationNotes: 'Warning issued; post remains intact' });
    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
    expect(resolveRes.body.data.history.length).toBeGreaterThanOrEqual(3);

    // Reported post was NOT auto-deleted
    const postStillExists = await Post.findById(post._id);
    expect(postStillExists).toBeTruthy();

    // Platform settings update & validation
    const invalidSettings = await request(app)
      .put('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderation: { autoReviewReportThreshold: 999 } });
    expect(invalidSettings.statusCode).toBe(400);

    const updateSettings = await request(app)
      .put('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        platformName: 'CodeMandli Enterprise',
        allowNewRegistrations: false,
      });
    expect(updateSettings.statusCode).toBe(200);
    expect(updateSettings.body.data.platformName).toBe('CodeMandli Enterprise');

    const blockedSignup = await request(app).post('/api/v1/auth/register').send({
      username: 'new_blocked',
      email: 'new_blocked@example.com',
      password: 'Password123!',
    });
    expect(blockedSignup.statusCode).toBe(403);
  });
});
