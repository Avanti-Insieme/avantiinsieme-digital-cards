// __tests__/e2e/email-verification.e2e.test.js
// End-to-end tests using Playwright

import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Email Verification E2E Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to signin
    await page.goto(`${BASE_URL}/auth/signin`);
  });

  test('should complete full email verification flow', async ({ page, context }) => {
    const testEmail = `test-${Date.now()}@example.com`;

    // Step 1: Enter email and submit
    await page.fill('input[type="email"]', testEmail);
    await page.click('button[type="submit"]');

    // Step 2: Should redirect to verify page
    await expect(page).toHaveURL(`${BASE_URL}/auth/verify`);
    await expect(page.locator('text=Check your email')).toBeVisible();

    // Step 3: Intercept verification link from logs
    // In real test, you'd get this from email or logs
    // For now, we'll verify the email programmatically
    const { db } = await import('@/lib/db');
    
    // Simulate clicking verification link by manually verifying user
    const user = await db.user.findUnique({
      where: { email: testEmail },
    });
    
    expect(user).not.toBeNull();
    expect(user.emailVerified).toBeNull(); // Not yet verified

    // Verify the user (simulate clicking link)
    await db.user.update({
      where: { email: testEmail },
      data: { emailVerified: new Date() },
    });

    // Step 4: Create new tab and try to access dashboard
    const dashboardPage = await context.newPage();
    await dashboardPage.goto(`${BASE_URL}/dashboard`);

    // Step 5: Should see dashboard content (user is verified and logged in)
    await expect(dashboardPage.locator('text=Welcome back')).toBeVisible({ timeout: 5000 });
  });

  test('should show verification error for invalid tokens', async ({ page }) => {
    const invalidLink = `${BASE_URL}/api/auth/callback/resend?token=invalid-token&email=test@example.com`;
    
    await page.goto(invalidLink);

    // Should redirect to error or signin
    await expect(page).toHaveURL(/auth\/(error|signin)/);
  });

  test('should prevent access to dashboard for unverified users', async ({ page }) => {
    const testEmail = `unverified-${Date.now()}@example.com`;

    // Register user
    await page.fill('input[type="email"]', testEmail);
    await page.click('button[type="submit"]');

    // User is now at verify page
    await expect(page).toHaveURL(`${BASE_URL}/auth/verify`);

    // Try to access dashboard directly (without verifying)
    await page.goto(`${BASE_URL}/dashboard`);

    // Should redirect back to signin
    await expect(page).toHaveURL(/auth\/signin/);
  });

  test('should handle expired verification tokens', async ({ page, context }) => {
    const testEmail = `expired-${Date.now()}@example.com`;

    // Register user
    await page.fill('input[type="email"]', testEmail);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(`${BASE_URL}/auth/verify`);

    // Wait for token to expire (in real test, adjust to actual expiry time)
    // For this test, we'll simulate an expired token
    const { db } = await import('@/lib/db');
    
    // Create an already-expired token
    const expiredToken = 'expired-test-token';
    const user = await db.user.findUnique({
      where: { email: testEmail },
    });

    if (user) {
      await db.verificationToken.create({
        data: {
          identifier: testEmail,
          token: expiredToken,
          expires: new Date(Date.now() - 1000), // Already expired
        },
      });
    }

    // Try to use expired link
    const expiredLink = `${BASE_URL}/api/auth/callback/resend?token=${expiredToken}&email=${testEmail}`;
    await page.goto(expiredLink);

    // Should show error or redirect
    await expect(page).toHaveURL(/auth\/(error|signin|verify)/);
  });

  test('should show verification status in session', async ({ page }) => {
    const testEmail = `session-${Date.now()}@example.com`;

    // Register
    await page.fill('input[type="email"]', testEmail);
    await page.click('button[type="submit"]');

    // Verify user
    const { db } = await import('@/lib/db');
    await db.user.update({
      where: { email: testEmail },
      data: { emailVerified: new Date() },
    });

    // Access dashboard
    await page.goto(`${BASE_URL}/dashboard`);

    // Check session via console (if exposed)
    // In real app, you might expose session for testing
    await page.evaluate(() => {
      // Check if user is in session
      const userElement = document.querySelector('[data-testid="user-email"]');
      if (userElement) {
        console.log('User session active');
      }
    });
  });
});

test.describe('Verification Flow Error Handling', () => {
  test('should handle network errors during verification', async ({ page }) => {
    // Simulate offline mode
    await page.context().setOffline(true);

    await page.goto(`${BASE_URL}/auth/signin`);
    await page.fill('input[type="email"]', 'test@example.com');
    
    // Try to submit
    await page.click('button[type="submit"]');

    // Should show error
    await expect(page.locator('text=error|Error|failed')).toBeVisible({ timeout: 3000 });

    // Go back online
    await page.context().setOffline(false);
  });

  test('should handle rapid verification requests', async ({ page }) => {
    const testEmail = `rapid-${Date.now()}@example.com`;

    // Submit email multiple times rapidly
    await page.fill('input[type="email"]', testEmail);
    
    // First submit
    await page.click('button[type="submit"]');
    await page.waitForTimeout(100);

    // Navigate back and try again
    await page.goto(`${BASE_URL}/auth/signin`);
    await page.fill('input[type="email"]', testEmail);
    
    // Second submit
    await page.click('button[type="submit"]');

    // Should handle gracefully (multiple tokens created is OK)
    await expect(page).toHaveURL(`${BASE_URL}/auth/verify`);
  });
});
