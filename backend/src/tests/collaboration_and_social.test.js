import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import jwt from 'jsonwebtoken';

describe('Projects, Collaborations, Connections & Dashboard', () => {
  let token1;
  let token2;
  let user1;
  let user2;

  beforeEach(async () => {
    user1 = await User.create({ username: 'alice', email: 'alice@example.com', password: 'password123' });
    user2 = await User.create({ username: 'bob', email: 'bob@example.com', password: 'password123' });
    await Profile.create({ user: user1._id, fullName: 'Alice', skills: ['React', 'Node.js'] });
    await Profile.create({ user: user2._id, fullName: 'Bob', skills: ['Python', 'AI/ML'] });
    token1 = jwt.sign({ id: user1._id }, process.env.JWT_SECRET);
    token2 = jwt.sign({ id: user2._id }, process.env.JWT_SECRET);
  });

  it('should create project, request collaboration, accept, and update dashboard counts', async () => {
    const projRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'CodeMandli AI',
        description: 'Collaborative developer AI assistant project',
        category: 'AI/ML',
        requiredSkills: ['Python', 'React'],
      });

    expect(projRes.statusCode).toBe(201);
    const projectId = projRes.body.data._id;

    // User 2 requests to join
    const joinRes = await request(app)
      .post(`/api/v1/collaborations/${projectId}/request`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ message: 'I know Python!', role: 'Backend' });

    expect(joinRes.statusCode).toBe(201);
    const reqId = joinRes.body.data._id;

    // User 1 accepts
    const acceptRes = await request(app)
      .put(`/api/v1/collaborations/${reqId}/accept`)
      .set('Authorization', `Bearer ${token1}`);

    expect(acceptRes.statusCode).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');

    // Verify user 2 is now a member
    const detailRes = await request(app)
      .get(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${token1}`);
    expect(detailRes.body.data.members.length).toBe(2);

    // Verify dashboard stats for user1
    const statsRes = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${token1}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.projectsCount).toBe(1);
  });

  it('should discover developers, prevent duplicate requests, accept connection, and update count', async () => {
    const discoverRes = await request(app)
      .get('/api/v1/connections/discover?skills=Python')
      .set('Authorization', `Bearer ${token1}`);

    expect(discoverRes.statusCode).toBe(200);
    expect(discoverRes.body.data.profiles.length).toBe(1);
    expect(discoverRes.body.data.profiles[0].user.username).toBe('bob');

    // Send request
    const sendRes = await request(app)
      .post(`/api/v1/connections/${user2._id}/request`)
      .set('Authorization', `Bearer ${token1}`);
    expect(sendRes.statusCode).toBe(201);

    // Duplicate request blocked
    const dupRes = await request(app)
      .post(`/api/v1/connections/${user2._id}/request`)
      .set('Authorization', `Bearer ${token1}`);
    expect(dupRes.statusCode).toBe(400);

    // Accept request
    const pendingRes = await request(app)
      .get('/api/v1/connections/requests')
      .set('Authorization', `Bearer ${token2}`);
    expect(pendingRes.body.data.length).toBe(1);

    const acceptRes = await request(app)
      .put(`/api/v1/connections/${pendingRes.body.data[0]._id}/accept`)
      .set('Authorization', `Bearer ${token2}`);
    expect(acceptRes.statusCode).toBe(200);

    // Dashboard connection count = 1
    const statsRes = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${token1}`);
    expect(statsRes.body.data.connectionsCount).toBe(1);
  });
});
