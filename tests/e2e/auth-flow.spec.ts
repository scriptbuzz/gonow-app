import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
    test('Successful Login as Manager', async ({ page }) => {
        // Navigate to the app
        await page.goto('/');

        // Wait for the login form to be ready
        const emailInput = page.locator('input[type="email"]');
        await expect(emailInput).toBeVisible({ timeout: 15000 });

        // Fill in credentials
        await emailInput.fill('manager@thewarehouse.com');
        await page.locator('input[type="password"]').fill('Felfel7elo');

        // Click Sign In
        await page.locator('button[type="submit"]', { hasText: 'Sign In' }).click();

        // Verify successful login
        // Managers should see 'Team' in the sidebar
        await expect(page.locator('button', { hasText: 'Team' })).toBeVisible({ timeout: 15000 });

        // Also verify the calendar is visible
        await expect(page.locator('h1')).toContainText(/January|February|March|April|May|June|July|August|September|October|November|December/);
    });

    test('Successful Logout', async ({ page }) => {
        // Login first
        await page.goto('/');
        await page.locator('input[type="email"]').fill('manager@thewarehouse.com');
        await page.locator('input[type="password"]').fill('Felfel7elo');
        await page.locator('button[type="submit"]', { hasText: 'Sign In' }).click();

        // Wait for the app to load and find Sign Out
        const signOutButton = page.locator('button', { hasText: 'Sign Out' });
        await expect(signOutButton).toBeVisible({ timeout: 15000 });

        // Click Sign Out
        await signOutButton.click();

        // Verify redirected back to login page
        await expect(page.locator('input[type="email"]')).toBeVisible();
    });
});
