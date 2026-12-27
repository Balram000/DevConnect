import request from 'supertest';
import app from '../app.js';
import User from '../models/usermodel.js';
import Profile from '../models/profile.model.js';
import Project from '../models/project.model.js';
import Post from '../models/post.model.js';
import './setup.js';

const createTestUser = async (suffix, role = 'user') => {
  const res = await request(app).post('/api/v1/auth/register').send({
    username: `dev_${suffix}`,
    email: `dev_${suffix}@example.com`,
    password: 'password123',
    fullName: `Developer ${suffix}`,
  });

  const user = res.body.data.user;
  if (role === 'admin') {
    await User.findByIdAndUpdate(user._id, { role: 'admin' });
  }

  return {
    token: res.body.data.token,
    user,
  };
};

describe('CodeMandli Advanced & Security Features (Phases 3-9)', () => {
  it('supports profile coverImage, completion percentage, and activity feed', async () => {
    const { token, user } = await createTestUser('prof1');

    const updateRes = await request(app)
      .put('/api/v1/profiles/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bio: 'Full-stack engineer building distributed apps',
        location: 'Bengaluru',
        coverImage: 'https://example.com/cover.png',
        skills: ['React', 'Node.js', 'MongoDB'],
        githubUrl: 'https://github.com/octocat',
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.coverImage).toBe('https://example.com/cover.png');
    expect(updateRes.body.data.profileCompletion.percentage).toBeGreaterThan(40);

    const activityRes = await request(app)
      .get(`/api/v1/profiles/${user._id}/activity`)
      .set('Authorization', `Bearer ${token}`);

    expect(activityRes.statusCode).toBe(200);
    expect(Array.isArray(activityRes.body.data)).toBe(true);
  });

  it('returns dashboard completion, suggested developers, and trending projects', async () => {
    const alice = await createTestUser('dash1');
    const bob = await createTestUser('dash2');

    await Profile.findOneAndUpdate({ user: alice.user._id }, { skills: ['React', 'TypeScript'] });
    await Profile.findOneAndUpdate({ user: bob.user._id }, { skills: ['React', 'Node.js'] });

    await Project.create({
      title: 'Realtime IDE',
      description: 'Collaborative browser IDE',
      category: 'Web Development',
      owner: bob.user._id,
      members: [bob.user._id],
      requiredSkills: ['React'],
    });

    const res = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${alice.token}`);

    expect(res.statusCode).toBe(200);
    expect(typeof res.body.data.profileCompletion?.percentage).toBe('number');
    expect(Array.isArray(res.body.data.suggestedDevelopers)).toBe(true);
    expect(Array.isArray(res.body.data.trendingProjects)).toBe(true);
    expect(res.body.data.trendingProjects.length).toBeGreaterThanOrEqual(1);
  });

  it('supports post hashtags, code snippets, bookmarks, and trending hashtags', async () => {
    const { token } = await createTestUser('feed1');

    const createRes = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        content: 'Sharing a clean debounce helper #React #Performance',
        codeSnippet: {
          language: 'javascript',
          filename: 'useDebounce.js',
          code: 'export const ping = () => "pong";',
        },
      });

    expect(createRes.statusCode).toBe(201);
    const postId = createRes.body.data._id;
    expect(createRes.body.data.hashtags).toEqual(expect.arrayContaining(['react', 'performance']));
    expect(createRes.body.data.codeSnippet.language).toBe('javascript');

    const bookmarkRes = await request(app)
      .post(`/api/v1/posts/${postId}/bookmark`)
      .set('Authorization', `Bearer ${token}`);
    expect(bookmarkRes.statusCode).toBe(200);
    expect(bookmarkRes.body.data.bookmarks.length).toBe(1);

    const bookmarkedList = await request(app)
      .get('/api/v1/posts?bookmarked=true')
      .set('Authorization', `Bearer ${token}`);
    expect(bookmarkedList.statusCode).toBe(200);
    expect(bookmarkedList.body.data.data.some((p) => p._id === postId)).toBe(true);

    const trendingRes = await request(app)
      .get('/api/v1/posts/trending-hashtags')
      .set('Authorization', `Bearer ${token}`);
    expect(trendingRes.statusCode).toBe(200);
    expect(Array.isArray(trendingRes.body.data)).toBe(true);
  });

  it('supports project tasks, milestones, bookmarks, and collaborator invitations', async () => {
    const owner = await createTestUser('projowner');
    const invitee = await createTestUser('projinvitee');

    const projRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'AI Pair Programmer',
        description: 'Collaborative code review platform',
        category: 'Web Development',
        requiredSkills: ['Node.js', 'React'],
      });
    expect(projRes.statusCode).toBe(201);
    const projectId = projRes.body.data._id;

    const taskRes = await request(app)
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Setup WebSockets', priority: 'high', status: 'in-progress' });
    expect(taskRes.statusCode).toBe(201);
    expect(taskRes.body.data.length).toBe(1);

    const milestoneRes = await request(app)
      .post(`/api/v1/projects/${projectId}/milestones`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Beta Launch' });
    expect(milestoneRes.statusCode).toBe(201);
    expect(milestoneRes.body.data.length).toBe(1);

    const bmRes = await request(app)
      .post(`/api/v1/projects/${projectId}/bookmark`)
      .set('Authorization', `Bearer ${invitee.token}`);
    expect(bmRes.statusCode).toBe(200);
    expect(bmRes.body.data.bookmarked).toBe(true);

    const inviteRes = await request(app)
      .post(`/api/v1/collaborations/${projectId}/invite`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ userId: invitee.user._id, role: 'Frontend Lead' });
    expect(inviteRes.statusCode).toBe(201);
    const requestId = inviteRes.body.data._id;

    const acceptRes = await request(app)
      .put(`/api/v1/collaborations/${requestId}/accept`)
      .set('Authorization', `Bearer ${invitee.token}`);
    expect(acceptRes.statusCode).toBe(200);
  });

  it('supports global search, user blocking, upload delete ownership, github input check, and admin analytics', async () => {
    const alice = await createTestUser('sec1');
    const bob = await createTestUser('sec2');
    const admin = await createTestUser('secadmin', 'admin');

    await Post.create({ author: alice.user._id, content: 'UniqueSearchTermAlpha post' });

    const searchRes = await request(app)
      .get('/api/v1/search?q=UniqueSearchTermAlpha')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.data.posts.length).toBe(1);

    const blockRes = await request(app)
      .post(`/api/v1/users/${bob.user._id}/block`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(blockRes.statusCode).toBe(200);

    const blockedList = await request(app)
      .get('/api/v1/users/blocked')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(blockedList.statusCode).toBe(200);
    expect(blockedList.body.data.some((u) => u._id === bob.user._id)).toBe(true);

    const unblockRes = await request(app)
      .delete(`/api/v1/users/${bob.user._id}/block`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(unblockRes.statusCode).toBe(200);

    const uploadRes = await request(app)
      .post('/api/v1/upload/image')
      .set('Authorization', `Bearer ${alice.token}`)
      .attach('file', Buffer.from('hello world'), 'note.txt');
    expect(uploadRes.statusCode).toBe(200);
    const { publicId } = uploadRes.body.data;

    const bobDeleteRes = await request(app)
      .delete(`/api/v1/upload/image/${publicId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobDeleteRes.statusCode).toBe(403);

    const aliceDeleteRes = await request(app)
      .delete(`/api/v1/upload/image/${publicId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(aliceDeleteRes.statusCode).toBe(200);

    const invalidGithub = await request(app)
      .get('/api/v1/github/invalid username!')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(invalidGithub.statusCode).toBe(400);

    const statsRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.analytics).toBeDefined();
    expect(Array.isArray(statsRes.body.data.analytics.dailySignups)).toBe(true);
  });
});
