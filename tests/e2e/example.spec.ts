import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
    await page.goto('/');

    // Expect a title "to contain" a substring.
    // Note: Adjust this to match your actual app title in index.html or set by React
    await expect(page).toHaveTitle(/GoNow/);
});
