import { test, expect } from '@playwright/test';

const suffix = Math.floor(1000 + Math.random() * 9000);
const userA = {
  fullName: 'E2E Alice',
  username: `e2e_alice_${suffix}`,
  email: `e2e_alice_${suffix}@example.com`,
  password: 'Password123!',
};
const userB = {
  fullName: 'E2E Bob',
  username: `e2e_bob_${suffix}`,
  email: `e2e_bob_${suffix}@example.com`,
  password: 'Password123!',
};

test.describe('CodeMandli Full-Stack E2E Browser Suite', () => {
  test('complete user journey: auth, profile, projects, feed, discovery, connections, two-user real-time chat, notifications, and responsive UI', async ({ browser }) => {
    const contextA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageA = await contextA.newPage();

    const pageErrors = [];
    const server500s = [];
    pageA.on('pageerror', (err) => pageErrors.push(err.message));
    pageA.on('response', (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    // A. Protected route redirect & Registration & Login
    await pageA.goto('/dashboard');
    await expect(pageA).toHaveURL(/\/login/);

    await pageA.goto('/register');
    await pageA.fill('input[name="fullName"]', userA.fullName);
    await pageA.fill('input[name="username"]', userA.username);
    await pageA.fill('input[name="email"]', userA.email);
    await pageA.fill('input[name="password"]', userA.password);
    await pageA.fill('input[name="confirmPassword"]', userA.password);
    await pageA.click('button[type="submit"]');
    await expect(pageA).toHaveURL(/\/login/);

    // Invalid login should show toast and stay on /login without reload wiping email
    await pageA.fill('input[name="email"]', userA.email);
    await pageA.fill('input[name="password"]', 'WrongPass999');
    await pageA.click('button[type="submit"]');
    await expect(pageA.locator('text=Invalid credentials')).toBeVisible();
    await expect(pageA).toHaveURL(/\/login/);
    await expect(pageA.locator('input[name="email"]')).toHaveValue(userA.email);

    // Valid login
    await pageA.fill('input[name="password"]', userA.password);
    await pageA.click('button[type="submit"]');
    await expect(pageA).toHaveURL(/\/dashboard/);
    await expect(pageA.locator(`h1:has-text("${userA.username}!")`)).toBeVisible();

    // Session persistence after refresh
    await pageA.reload();
    await expect(pageA).toHaveURL(/\/dashboard/);
    await expect(pageA.locator(`h1:has-text("${userA.username}!")`)).toBeVisible();

    // H. Profile update & persistence
    await pageA.goto('/profile');
    await pageA.click('button:has-text("Edit Profile")');
    await pageA.fill('input[placeholder*="City, Country"]', 'Austin, TX');
    await pageA.fill('textarea[placeholder*="Tell other developers"]', 'Senior Full Stack E2E Tester');
    await pageA.fill('input[placeholder*="Add a skill"]', 'React');
    await pageA.click('button:has-text("Add")');
    await pageA.fill('input[placeholder*="Add a skill"]', 'Node.js');
    await pageA.click('button:has-text("Add")');
    await pageA.fill('input[placeholder*="github.com"]', 'https://github.com/e2e-alice');
    await pageA.click('button:has-text("Save Changes")');
    await expect(pageA.locator('text=Profile updated successfully')).toBeVisible();

    await pageA.reload();
    await expect(pageA.locator('text=Austin, TX')).toBeVisible();
    await expect(pageA.locator('text=Senior Full Stack E2E Tester')).toBeVisible();
    await expect(pageA.locator('span.badge:has-text("React")')).toBeVisible();

    // C. Projects: Create, View Details, Dashboard count, Delete
    await pageA.goto('/projects');
    await pageA.click('button:has-text("Create Project")');
    await pageA.fill('input[placeholder="Enter project title"]', 'E2E Test Project');
    await pageA.fill('textarea[placeholder*="Describe your project"]', 'A full-stack project created during Playwright verification.');
    await pageA.fill('input[placeholder*="React, Node.js"]', 'React, Express, MongoDB');
    await pageA.locator('form button[type="submit"]:has-text("Create Project")').click();
    await expect(pageA.locator('text=Project created successfully')).toBeVisible();
    await expect(pageA.locator('h3:has-text("E2E Test Project")')).toBeVisible();

    await pageA.click('a:has-text("View Details")');
    await expect(pageA).toHaveURL(/\/projects\/[a-f0-9]+/);
    await expect(pageA.locator('h1:has-text("E2E Test Project")')).toBeVisible();

    await pageA.goto('/dashboard');
    await expect(pageA.locator('p:has-text("Projects") + p')).toHaveText('1');

    // Delete test project
    await pageA.goto('/projects');
    await pageA.click('a:has-text("View Details")');
    pageA.once('dialog', (dialog) => dialog.accept());
    await pageA.click('button:has-text("Delete")');
    await expect(pageA).toHaveURL(/\/projects$/);

    // D. Feed: Create post, like, comment, edit, delete
    await pageA.goto('/feed');
    await pageA.fill('textarea[placeholder*="Share a technical insight"]', 'Hello CodeMandli E2E Feed Post!');
    await pageA.click('button:has-text("Post")');
    await expect(pageA.locator('textarea[placeholder*="Share a technical insight"]')).toHaveValue('');
    await expect(pageA.locator('p', { hasText: 'Hello CodeMandli E2E Feed Post!' }).first()).toBeVisible();

    // Like post
    const postCard = pageA.locator('.card', { hasText: 'Hello CodeMandli E2E Feed Post!' }).first();
    await postCard.locator('button').filter({ hasText: '0' }).first().click();
    await expect(postCard.locator('button').filter({ hasText: '1' }).first()).toBeVisible();

    // Comment
    await postCard.locator('button').filter({ hasText: '0' }).first().click();
    await postCard.locator('input[placeholder="Write a comment..."]').fill('Awesome E2E comment!');
    await postCard.locator('button:has-text("Comment")').click();
    await expect(postCard.locator('text=Awesome E2E comment!')).toBeVisible();

    // Edit post
    await postCard.locator('button[title="Edit post"]').click();
    const editingCard = pageA.locator('.card', { has: pageA.locator('button:has-text("Save")') }).first();
    await editingCard.locator('textarea').fill('Hello CodeMandli E2E Feed Post (Edited)!');
    await editingCard.locator('button:has-text("Save")').click();
    await expect(pageA.locator('p', { hasText: 'Hello CodeMandli E2E Feed Post (Edited)!' }).first()).toBeVisible();

    // Delete test post
    const editedCard = pageA.locator('.card', { hasText: 'Hello CodeMandli E2E Feed Post (Edited)!' }).first();
    await editedCard.locator('button[title="Delete post"]').click();
    await expect(pageA.locator('text=Post deleted')).toBeVisible();

    // E. Second user (Account B) registers, discovers Account A, sends connection request
    const contextB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageB = await contextB.newPage();
    pageB.on('pageerror', (err) => pageErrors.push(err.message));
    pageB.on('response', (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    await pageB.goto('/register');
    await pageB.fill('input[name="fullName"]', userB.fullName);
    await pageB.fill('input[name="username"]', userB.username);
    await pageB.fill('input[name="email"]', userB.email);
    await pageB.fill('input[name="password"]', userB.password);
    await pageB.fill('input[name="confirmPassword"]', userB.password);
    await pageB.click('button[type="submit"]');
    await expect(pageB).toHaveURL(/\/login/);

    await pageB.fill('input[name="email"]', userB.email);
    await pageB.fill('input[name="password"]', userB.password);
    await pageB.click('button[type="submit"]');
    await expect(pageB).toHaveURL(/\/dashboard/);

    await pageB.goto('/discover');
    await pageB.fill('input[placeholder*="Search name"]', userA.username);
    await pageB.click('button:has-text("Search")');
    const aliceCard = pageB.locator('.card', { hasText: userA.username }).first();
    await expect(aliceCard).toBeVisible();
    await aliceCard.locator('button:has-text("Connect")').click();
    await expect(pageB.locator('text=Connection request sent')).toBeVisible();

    // Account A accepts request on Dashboard & verifies count = 1
    await pageA.goto('/dashboard');
    await expect(pageA.locator(`text=@${userB.username} wants to connect`)).toBeVisible();
    await pageA.locator('button[title="Accept"]').first().click();
    await expect(pageA.locator('text=Connection request accepted')).toBeVisible();
    await expect(pageA.locator('p:has-text("Connections") + p')).toHaveText('1');

    // F. Real-time Chat between Account A & Account B + reload persistence
    await pageA.goto('/chat');
    await pageA.click('button[aria-label="New conversation"]');
    await pageA.fill('input[placeholder="Search developers..."]', userB.username);
    await pageA.locator(`text=@${userB.username}`).first().click();
    await pageA.click('button:has-text("Start Chat")');

    // Account B opens Chat & selects conversation with Account A
    await pageB.goto('/chat');
    await pageB.locator(`text=${userA.fullName}`).first().click();

    // Account A sends message and Account B receives in real time
    const testMsg = `Real-time hello ${suffix}`;
    await pageA.fill('input[placeholder="Type a message..."]', testMsg);
    await pageA.click('button[aria-label="Send message"]');
    await expect(pageA.locator('p', { hasText: testMsg }).first()).toBeVisible();
    await expect(pageB.locator('p', { hasText: testMsg }).first()).toBeVisible();

    // Refresh Account B and verify message history persisted
    await pageB.reload();
    await pageB.locator(`text=${userA.fullName}`).first().click();
    await expect(pageB.locator('p', { hasText: testMsg }).first()).toBeVisible();

    // G. Notifications check
    await pageA.goto('/notifications');
    await expect(pageA.locator('h1:has-text("Notifications")')).toBeVisible();
    await pageA.click('button:has-text("Mark All Read")');
    await expect(pageA.locator('text=All notifications marked as read')).toBeVisible();

    // I. Responsive checks (Tablet & Mobile)
    await pageA.setViewportSize({ width: 768, height: 1024 });
    await pageA.goto('/dashboard');
    const tabletOverflow = await pageA.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(tabletOverflow).toBe(false);

    await pageA.setViewportSize({ width: 375, height: 812 });
    await expect(pageA.locator('button[aria-label="Toggle menu"]')).toBeVisible();
    await pageA.click('button[aria-label="Toggle menu"]');
    await expect(pageA.locator('nav a:has-text("Discover")').last()).toBeVisible();

    // Logout test
    await pageA.locator('nav button').last().click();
    await expect(pageA).toHaveURL(/\/login/);

    expect(pageErrors).toEqual([]);
    expect(server500s).toEqual([]);

    await contextA.close();
    await contextB.close();
  });
});
