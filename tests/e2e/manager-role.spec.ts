import { test, expect } from '@playwright/test';

test.describe('Manager Role Access', () => {
    test.beforeEach(async ({ page }) => {
        // 1. Login
        await page.goto('/');
        await expect(page.locator('text=Sign In').first()).toBeVisible();
        await page.fill('input[type="email"]', 'manager@thewarehouse.com');
        await page.fill('input[type="password"]', 'Felfel7elo');
        await page.click('button:has-text("Sign In")');

        // 2. Verify Dashboard (Calendar) access to confirm login
        await expect(page.locator('text=Delivery Calendar').first()).toBeVisible();
    });

    // Test 1: Verify Access to "Team" Section
    test('should access Team section', async ({ page }) => {
        const teamNav = page.getByRole('button', { name: 'Team' });
        await expect(teamNav).toBeVisible();
        await teamNav.click();

        // Managers can see the "Add Member" button
        await expect(page.getByRole('button', { name: 'Add Member' })).toBeVisible();
        // Should also see header
        await expect(page.getByRole('heading', { name: 'Team Members' })).toBeVisible();
    });

    // Test 2: Verify Access to "Manage Delivery" Section
    test('should access Manage Delivery section', async ({ page }) => {
        const manageDeliveryNav = page.getByRole('button', { name: 'Manage Delivery' });
        await expect(manageDeliveryNav).toBeVisible();
        await manageDeliveryNav.click();

        // Managers can add customers
        // NOTE: The button is explicitly named "Add New Customer" in code (CategoryManagement.tsx), 
        // but might just be "Add Customer" if screen is small or localization varies. 
        // We will target the localized string "Add New Customer" which we saw in en.json and the Component.
        await expect(page.getByRole('button', { name: 'Add New Customer' })).toBeVisible();

        // Header verification (Content heading h2)
        await expect(page.getByRole('heading', { name: 'Manage Delivery', level: 2 })).toBeVisible();
    });

    // Test 3: Verify Access to "Reports" Section
    test('should access Reports section', async ({ page }) => {
        const reportsNav = page.getByRole('button', { name: 'Reports' });
        await expect(reportsNav).toBeVisible();
        await reportsNav.click();

        // Check for specific report content (Delivery Status Report button)
        await expect(page.getByText('Delivery Status Report', { exact: true })).toBeVisible();
    });

    // Test 4: Verify Access to "App Status" Section
    test('should access App Status section', async ({ page }) => {
        const appStatusNav = page.getByRole('button', { name: 'App Status' });
        await expect(appStatusNav).toBeVisible();
        await appStatusNav.click();

        // Check for header
        // Using .first() because "App Status" appears in the sidebar and as a heading
        await expect(page.getByRole('heading', { name: 'App Status' }).first()).toBeVisible();

        // Check for specific content like "System Health"
        await expect(page.locator('text=System Health')).toBeVisible();
    });
});
