import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/usermodel.js';
import Story from '../models/story.model.js';
import Notification from '../models/notification.model.js';

describe('Stories, Short Videos & Enhanced Social Feed API', () => {
  let owner;
  let viewer;
  let ownerToken;
  let viewerToken;

  beforeEach(async () => {
    owner = await User.create({
      username: 'dev_owner',
      email: 'owner@devconnect.test',
      password: 'password123',
    });
    viewer = await User.create({
      username: 'dev_viewer',
      email: 'viewer@devconnect.test',
      password: 'password123',
    });
    ownerToken = jwt.sign({ id: owner._id }, process.env.JWT_SECRET);
    viewerToken = jwt.sign({ id: viewer._id }, process.env.JWT_SECRET);
  });

  it('handles story creation, 24h expiry filtering, unique views, reactions, replies & authz', async () => {
    // Create active image story
    const createRes = await request(app)
      .post('/api/v1/stories')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        mediaUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        mediaType: 'image',
        caption: 'Shipping v2 tonight!',
      });
    expect(createRes.statusCode).toBe(201);
    const storyId = createRes.body.data._id;

    // Create already-expired story directly
    await Story.create({
      author: owner._id,
      mediaUrl: 'https://res.cloudinary.com/demo/image/upload/old.jpg',
      mediaType: 'image',
      caption: 'Expired story',
      expiresAt: new Date(Date.now() - 60_000),
    });

    // Viewer fetches active stories -> only active story shown & marked unseen
    const listRes = await request(app)
      .get('/api/v1/stories')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].stories.length).toBe(1);
    expect(listRes.body.data[0].hasUnseen).toBe(true);

    // Record view twice -> counted once
    const view1 = await request(app)
      .post(`/api/v1/stories/${storyId}/view`)
      .set('Authorization', `Bearer ${viewerToken}`);
    const view2 = await request(app)
      .post(`/api/v1/stories/${storyId}/view`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(view1.statusCode).toBe(200);
    expect(view2.body.data.viewsCount).toBe(1);

    // Non-owner cannot list viewers
    const forbiddenViewers = await request(app)
      .get(`/api/v1/stories/${storyId}/viewers`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(forbiddenViewers.statusCode).toBe(403);

    // Owner can list viewers
    const viewersRes = await request(app)
      .get(`/api/v1/stories/${storyId}/viewers`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(viewersRes.statusCode).toBe(200);
    expect(viewersRes.body.data.length).toBe(1);

    // React to story twice with different emoji -> replaced, no duplicate
    await request(app)
      .post(`/api/v1/stories/${storyId}/react`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ emoji: '🔥' });
    const react2 = await request(app)
      .post(`/api/v1/stories/${storyId}/react`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ emoji: '🚀' });
    expect(react2.statusCode).toBe(200);
    expect(react2.body.data.reactions.length).toBe(1);
    expect(react2.body.data.reactions[0].emoji).toBe('🚀');

    // Reply to story
    const replyRes = await request(app)
      .post(`/api/v1/stories/${storyId}/reply`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ message: 'Looks awesome!' });
    expect(replyRes.statusCode).toBe(201);

    // Non-owner cannot delete
    const forbidDelete = await request(app)
      .delete(`/api/v1/stories/${storyId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(forbidDelete.statusCode).toBe(403);

    // Owner deletes
    const deleteRes = await request(app)
      .delete(`/api/v1/stories/${storyId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(deleteRes.statusCode).toBe(200);
  });

  it('handles short video CRUD, hashtag filter, likes, bookmarks, comments, shares & authz', async () => {
    const createRes = await request(app)
      .post('/api/v1/videos')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        videoUrl: 'https://res.cloudinary.com/demo/video/upload/elephants.mp4',
        caption: 'Building a fast API #nodejs #react',
        duration: 32,
      });
    expect(createRes.statusCode).toBe(201);
    const videoId = createRes.body.data._id;
    expect(createRes.body.data.hashtags).toEqual(expect.arrayContaining(['nodejs', 'react']));

    // Filter by hashtag
    const listRes = await request(app)
      .get('/api/v1/videos?hashtag=nodejs&page=1&limit=10')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.data.length).toBe(1);

    // Like, bookmark, share & view
    const likeRes = await request(app)
      .post(`/api/v1/videos/${videoId}/like`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(likeRes.body.data.likes.length).toBe(1);

    const saveRes = await request(app)
      .post(`/api/v1/videos/${videoId}/bookmark`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(saveRes.body.data.saved).toBe(true);

    const shareRes = await request(app)
      .post(`/api/v1/videos/${videoId}/share`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(shareRes.body.data.sharesCount).toBe(1);

    const viewRes = await request(app)
      .post(`/api/v1/videos/${videoId}/view`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(viewRes.body.data.viewsCount).toBe(1);

    // Add comment
    const commentRes = await request(app)
      .post(`/api/v1/videos/${videoId}/comments`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ content: 'Super clean breakdown!' });
    expect(commentRes.statusCode).toBe(201);

    const commentsList = await request(app)
      .get(`/api/v1/videos/${videoId}/comments`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(commentsList.body.data.length).toBe(1);

    // Non-owner cannot delete
    const forbidDel = await request(app)
      .delete(`/api/v1/videos/${videoId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(forbidDel.statusCode).toBe(403);

    // Owner deletes
    const delRes = await request(app)
      .delete(`/api/v1/videos/${videoId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('supports video posts, @mention notifications, share tracking & recommended sort', async () => {
    const createRes = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        content: 'Big shoutout to @dev_viewer on our #devconnect launch!',
        video: {
          url: 'https://res.cloudinary.com/demo/video/upload/demo.mp4',
          duration: 18,
        },
      });
    expect(createRes.statusCode).toBe(201);
    const postId = createRes.body.data._id;
    expect(createRes.body.data.video.url).toContain('demo.mp4');
    expect(createRes.body.data.mentions.length).toBe(1);

    const mentionNotif = await Notification.findOne({
      recipient: viewer._id,
      type: 'mention',
      relatedPost: postId,
    });
    expect(mentionNotif).not.toBeNull();

    const shareRes = await request(app)
      .post(`/api/v1/posts/${postId}/share`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(shareRes.statusCode).toBe(200);
    expect(shareRes.body.data.sharesCount).toBe(1);

    const recRes = await request(app)
      .get('/api/v1/posts?sort=recommended')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(recRes.statusCode).toBe(200);
    expect(recRes.body.data.data[0]._id).toBe(postId);
  });
});
