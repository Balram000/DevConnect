import { test, expect } from '@playwright/test';

test.describe('CodeMandli Short Videos Sections & Download', () => {
  test('verifies short videos strips across sections and downloads a video on /reels', async ({ page }) => {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const email = `reel_e2e_${suffix}@example.com`;
    const password = 'Password123!';
    const username = `reel_e2e_${suffix}`;

    const pageErrors = [];
    const server500s = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Reel E2E User');
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', password);
    await page.fill('input[name="confirmPassword"]', password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/login/);

    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    // 1. Dashboard Short Videos strip
    await expect(page.locator('text=Community Short Videos')).toBeVisible();

    // 2. Feed Short Videos strip & video download button on video post
    await page.goto('/feed');
    await expect(page.locator('text=Feed Short Videos')).toBeVisible();
    await expect(page.locator('button:has-text("Download Video")').first()).toBeVisible();

    // 3. Projects Short Videos strip
    await page.goto('/projects');
    await expect(page.locator('text=Project Demo Reels')).toBeVisible();

    // 4. Discover Short Videos strip
    await page.goto('/discover');
    await expect(page.locator('text=Developer Spotlight Reels')).toBeVisible();

    // 5. Reels section filters & real browser video download
    await page.goto('/reels');
    await expect(page.locator('button:has-text("Tutorials")')).toBeVisible();
    await page.click('button:has-text("Projects")');
    await expect(page.locator('video').first()).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('button[aria-label="Download video"]').first().click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/codemandli-reel-.*\.webm/);

    expect(pageErrors).toEqual([]);
    expect(server500s).toEqual([]);
  });
});
