import { test, expect } from '@playwright/test';

test.describe('Route Management', () => {
    // Shared setup for all tests in this describe block
    test.beforeEach(async ({ page }) => {
        // 1. Login first
        await page.goto('/');
        await page.locator('input[type="email"]').fill('manager@thewarehouse.com');
        await page.locator('input[type="password"]').fill('Felfel7elo');
        await page.getByRole('button', { name: /Sign In/i }).click();
        await expect(page.getByText('Delivery Calendar')).toBeVisible({ timeout: 15000 });
    });

    test('Manager can Create, Complete, and Delete a Route', async ({ page }) => {
        // --- 1. Create Route ---

        // Better Strategy: Set Viewport to Mobile to use the explicit "+" button. It's safer.
        await page.setViewportSize({ width: 375, height: 812 });

        // Verify Mobile UI
        await expect(page.locator('h1')).toBeVisible();

        // Click the "+" button in the header
        await page.locator('button:has(svg.lucide-plus)').first().click();

        // Verify Modal Opened
        await expect(page.getByText('New Delivery Route')).toBeVisible();

        // Fill Details
        // Title is auto-generated/read-only.
        // Description
        await page.getByPlaceholder('General instructions for the delivery run...').fill('Automated Test Route');

        // Assignee: "Delivery Manager" select box
        await page.getByLabel('Delivery Manager').selectOption({ label: 'Manager' });

        // Add a Customer Stop
        await expect(page.getByText('Customer Delivery Route')).toBeVisible();
        // Select Customer
        await page.locator('select', { hasText: 'Select customer to add...' }).selectOption({ index: 1 }); // Select first available customer
        // Click "+" to add
        await page.locator('button:has(svg.lucide-plus)').last().click(); // The one next to customer select

        // Save
        await page.getByText('Save', { exact: true }).click();

        // Verify Route appears on Calendar
        // Route title includes "Route #", usually. But we put "Automated Test Route" in description, not title. 
        // Title is auto-generated.
        // We should look for the text of the auto-generated title or look for any task card.
        // Or we can rely on description visibility if we render it? CalendarView renders title. 
        // Wait, CalendarView (lines 164-178 of previous view) constructs displayTitle from route title.
        // If route title is "Route #123456...", we'll see "#123456...".
        // Since we can't easily predict the ID, let's just check that *a* route appears.
        // However, we just clicked "Save".
        // Let's check for "1 Stops" or wait for a card to appear.
        await expect(page.locator('.bg-amber-100')).toBeVisible(); // Pending status color


        // --- 2. Complete Delivery ---

        // Open the Route again (click the pending card)
        await page.locator('.bg-amber-100').first().click();

        // Verify Edit Modal Open
        await expect(page.getByText('Edit Delivery Route')).toBeVisible();

        // Check the checkbox for the first stop. 
        // The stop has a checkbox button.
        await page.locator('button:has(svg.lucide-square)').first().click();

        // Verify it turned into a check-square
        await expect(page.locator('svg.lucide-check-square')).toBeVisible();

        // Save (Complete)
        await page.getByText('Save', { exact: true }).click();

        // Verify Status Badge changed to COMPLETED (usually green badge)
        // We can check text content of the task card on calendar
        await expect(page.locator('.bg-green-100').first()).toBeVisible();


        // --- 3. Delete Route ---

        // Open Route Again
        await page.locator('.bg-green-100').first().click();

        // Submit Delete (Trash icon)
        // It's usually a red button with trash icon
        await page.locator('button.bg-red-50.text-red-600').click(); // Trash button

        // Confirm Delete (Confirmation Modal)
        // "Are you sure you want to delete this delivery route?"
        await expect(page.getByText('Delete Route?')).toBeVisible(); // Approximate title check or just confirm button
        // Or check text "Are you sure..."
        await page.getByRole('button', { name: 'Delete', exact: true }).click();

        // Verify Route is Gone
        await expect(page.locator('.bg-green-100')).not.toBeVisible();
    });
});
