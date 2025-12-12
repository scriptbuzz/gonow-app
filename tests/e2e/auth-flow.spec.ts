import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
    // Test User Credentials (as seeded in ensure-test-user.ts/seedFirestore.ts)
    const TEST_USER = {
        email: 'manager@yourcompany.com',
        password: 'password123',
        name: 'Manager',
    };

    test('User can Login and Logout successfully', async ({ page }) => {
        // 1. Navigate to the application
        await page.goto('/');

        // 2. Check if we are on the login page by looking for specific elements
        // The Auth component has "Sign In" or "Welcome Back" headers
        await expect(page.getByRole('heading', { name: /Welcome Back|Sign In/i })).toBeVisible();

        // 3. Perform Login
        await page.locator('input[type="email"]').fill(TEST_USER.email);
        await page.locator('input[type="password"]').fill(TEST_USER.password);

        // Click the submit button (Sign In)
        await page.getByRole('button', { name: /Sign In/i }).click();

        // 4. Verify successful login
        // We expect to see the main navigation or specific internal element
        // e.g., The text "Calendar" in the navigation or the User's name/initials
        await expect(page.getByText('Calendar')).toBeVisible({ timeout: 15000 }); // Wait for Auth loading

        // 5. Perform Logout
        // The logout button is usually in the sidebar or menu
        // On Desktop it's 'Sign Out', on mobile it might be hidden in a menu
        // We will assume desktop or accessible 'Sign Out' button

        // If mobile menu is closed, we might need to open it, but standard desktop view should show it.
        // Let's target the "Sign Out" button text
        await page.getByText('Sign Out', { exact: false }).first().click();

        // 6. Verify successful logout
        // Should be back at the login screen
        await expect(page.getByRole('heading', { name: /Welcome Back|Sign In/i })).toBeVisible();
    });
});
