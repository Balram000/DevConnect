/* eslint-env node */
import { test, expect } from '@playwright/test';

const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

test.describe('Enterprise Admin SaaS Dashboard E2E', () => {
  test('enforces non-admin redirect and verifies all 10 Admin SaaS sections live', async ({ browser }) => {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const regularEmail = `std_e2e_${suffix}@example.com`;
    const regularPassword = 'Password123!';

    // 1. Standard user cannot access /admin
    const userCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const userPage = await userCtx.newPage();
    await userPage.goto('/register');
    await userPage.fill('input[name="fullName"]', 'Standard User');
    await userPage.fill('input[name="username"]', `std_e2e_${suffix}`);
    await userPage.fill('input[name="email"]', regularEmail);
    await userPage.fill('input[name="password"]', regularPassword);
    await userPage.fill('input[name="confirmPassword"]', regularPassword);
    await userPage.click('button[type="submit"]');
    await expect(userPage).toHaveURL(/\/login/);

    await userPage.fill('input[name="email"]', regularEmail);
    await userPage.fill('input[name="password"]', regularPassword);
    await userPage.click('button[type="submit"]');
    await expect(userPage).toHaveURL(/\/dashboard/);

    await userPage.goto('/admin');
    await expect(userPage).toHaveURL(/\/dashboard/);
    await userCtx.close();

    // 2. Admin accesses full SaaS Console (if runtime admin env provided)
    test.skip(!adminEmail || !adminPassword, 'Runtime E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD not set');

    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await adminCtx.newPage();
    const pageErrors = [];
    const server500s = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    await page.goto('/login');
    await page.fill('input[name="email"]', adminEmail);
    await page.fill('input[name="password"]', adminPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/admin');
    await expect(page.locator('text=Total Registered Users')).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();

    // Collapsible sidebar toggle
    await page.click('button[aria-label="Collapse sidebar"]');
    await page.click('button[aria-label="Expand sidebar"]');

    // Visit every Admin section via sidebar
    await page.click('a:has-text("User Management")');
    await expect(page.locator('input[placeholder*="Search name"]')).toBeVisible();
    await page.locator('button:has-text("Details")').first().click();
    await expect(page.locator('text=Developer Account Details')).toBeVisible();
    await page.click('button[aria-label="Close drawer"]');

    await page.click('a:has-text("Posts Management")');
    await expect(page.locator('input[placeholder*="Search post content"]')).toBeVisible();

    await page.click('a:has-text("Projects Management")');
    await expect(page.locator('input[placeholder*="Search project title"]')).toBeVisible();

    await page.click('a:has-text("Comments Management")');
    await expect(page.locator('input[placeholder*="Search comment text"]')).toBeVisible();

    await page.click('a:has-text("Reports & Moderation")');
    await expect(page.locator('input[placeholder*="Search reason"]')).toBeVisible();

    await page.click('a:has-text("Analytics")');
    await expect(page.locator('text=User Registration Trends')).toBeVisible();

    await page.click('a:has-text("Roles & Permissions")');
    await expect(page.locator('text=Privilege Escalation Protection Active')).toBeVisible();

    await page.click('a:has-text("Activity Logs")');
    await expect(page.locator('text=admin_login').first()).toBeVisible();

    await page.click('a:has-text("Platform Settings")');
    await expect(page.locator('text=General Platform Configuration')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(server500s).toEqual([]);
    await adminCtx.close();
  });
});
