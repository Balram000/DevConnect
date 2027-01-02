import { test, expect } from '@playwright/test';

const suffix = Math.floor(1000 + Math.random() * 9000);
const devUser = {
  fullName: 'Adv Feature Tester',
  username: `adv_tester_${suffix}`,
  email: `adv_tester_${suffix}@example.com`,
  password: 'Password123!',
};

test.describe('CodeMandli Advanced Features Live Verification', () => {
  test('verifies dashboard completion, feed code snippets & hashtags & bookmarks, project tasks/milestones/save, global search, discovery preview, reels, settings, and theme toggle', async ({ page }) => {
    const pageErrors = [];
    const server500s = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    // Register & login
    await page.goto('/register');
    await page.fill('input[name="fullName"]', devUser.fullName);
    await page.fill('input[name="username"]', devUser.username);
    await page.fill('input[name="email"]', devUser.email);
    await page.fill('input[name="password"]', devUser.password);
    await page.fill('input[name="confirmPassword"]', devUser.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/login/);

    await page.fill('input[name="email"]', devUser.email);
    await page.fill('input[name="password"]', devUser.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    // 1. Dashboard widgets & theme toggle
    await expect(page.locator('text=Complete your developer profile')).toBeVisible();
    await page.click('button[aria-label="Toggle theme"]');
    await page.click('button[aria-label="Toggle theme"]');

    // 2. Feed: Code Snippet + #hashtag + Bookmark + Bookmarks tab
    await page.goto('/feed');
    await page.click('button:has-text("Code Snippet")');
    await page.fill('input[placeholder*="Filename"]', 'hello.js');
    await page.fill('textarea[placeholder*="Paste your code snippet"]', 'export const greet = () => "CodeMandli";');
    const uniqueTag = `tag${suffix}`;
    await page.fill(
      'textarea[placeholder*="Share a technical insight"]',
      `Testing live code snippets #${uniqueTag}`
    );
    await page.click('button:has-text("Post")');
    await expect(page.locator(`text=Testing live code snippets`)).toBeVisible();
    await expect(page.locator('text=hello.js')).toBeVisible();

    const feedCard = page.locator('.card', { hasText: `#${uniqueTag}` }).first();
    await feedCard.locator('button[title="Bookmark post"]').click();
    await expect(page.locator('text=Post saved to bookmarks')).toBeVisible();

    await page.click('button:has-text("Bookmarks")');
    await expect(page.locator(`text=Testing live code snippets`)).toBeVisible();
    await page.click('button:has-text("All Updates")');

    // Clean up post
    const cleanCard = page.locator('.card', { hasText: `#${uniqueTag}` }).first();
    await cleanCard.locator('button[title="Delete post"]').click();
    await expect(page.locator('text=Post deleted')).toBeVisible();

    // 3. Projects: Create -> Tasks -> Milestones -> Bookmark -> Global Search
    await page.goto('/projects');
    await page.click('button:has-text("Create Project")');
    const projectTitle = `Adv Suite ${suffix}`;
    await page.fill('input[placeholder="Enter project title"]', projectTitle);
    await page.fill('textarea[placeholder*="Describe your project"]', 'Live browser check for tasks, milestones, and search.');
    await page.fill('input[placeholder*="React, Node.js"]', 'React, Node.js');
    await page.locator('form button[type="submit"]:has-text("Create Project")').click();
    await expect(page.locator(`h3:has-text("${projectTitle}")`)).toBeVisible();

    await page.locator('.card', { hasText: projectTitle }).locator('a:has-text("View Details")').click();
    await expect(page.locator(`h1:has-text("${projectTitle}")`)).toBeVisible();

    // Task creation
    await page.click('button:has-text("Add Task")');
    await page.fill('input[placeholder="Task title *"]', 'Verify API Contracts');
    await page.click('button:has-text("Create Task")');
    await expect(page.getByText('Verify API Contracts', { exact: true })).toBeVisible();

    // Milestone creation
    await page.click('button:has-text("Add Milestone")');
    await page.fill('input[placeholder="Milestone title *"]', 'v1.0 Release');
    await page.click('button:has-text("Save Milestone")');
    await expect(page.getByText('v1.0 Release', { exact: true })).toBeVisible();

    // Bookmark project
    await page.click('button:has-text("Save")');
    await expect(page.locator('button:has-text("Saved")')).toBeVisible();

    // Global Search modal finds the project
    await page.click('button[aria-label="Global search"]');
    await page.fill('input[placeholder*="Search developers, projects, skills"]', projectTitle);
    await expect(page.locator('div[role="dialog"], .fixed', { hasText: projectTitle }).first()).toBeVisible();
    await page.keyboard.press('Escape');

    // Clean up project
    page.once('dialog', (dialog) => dialog.accept());
    await page.click('button:has-text("Delete")');
    await expect(page).toHaveURL(/\/projects$/);

    // 4. Discover, Profile Activity, Reels & Settings load cleanly
    await page.goto('/discover');
    await expect(page.locator('h1:has-text("Developer Network")')).toBeVisible();

    await page.goto('/profile');
    await page.click('button:has-text("Activity")');

    await page.goto('/reels');
    await expect(page).toHaveURL(/\/reels/);

    await page.goto('/settings');
    await expect(page).toHaveURL(/\/settings/);

    expect(pageErrors).toEqual([]);
    expect(server500s).toEqual([]);
  });
});
