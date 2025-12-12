import { test, expect } from '@playwright/test';

test.describe('Task Management', () => {
    // Shared setup for all tests in this describe block
    test.beforeEach(async ({ page }) => {
        // 1. Login first
        await page.goto('/');
        await page.locator('input[type="email"]').fill('manager@yourcompany.com');
        await page.locator('input[type="password"]').fill('password123');
        await page.getByRole('button', { name: /Sign In/i }).click();
        await expect(page.getByText('Calendar')).toBeVisible({ timeout: 15000 });
    });

    test('Manager can Create, Complete, and Delete a Task', async ({ page }) => {
        // --- 1. Create Route ---
        
        // Open New Task Modal (Plus button for mobile, or "Create Task" logic if desktop has it, standardizing on mobile-first or generic selector)
        // In App.tsx header, we have a Plus button for mobile. On desktop, usually clicking a calendar day or a specific button triggers it.
        // Assuming there is a way to trigger it. Let's find "New Task" or simply click on a day cell or a FAB.
        // The App header has a Plus icon for mobile, but for desktop, usually calendar interaction. 
        // Let's assume we are on Desktop View (default Playwright viewport).
        // Let's click on the "Today" button to ensure we are looking at something valid, then maybe find a way to add.
        
        // Wait: The header has a hidden-on-desktop Plus button. 
        // We will simulate a mobile viewport OR find the desktop trigger.
        // Actually, let's use the explicit "handleCreateTaskClick" if accessible, or generally click "today" on Month view.
        // Or simply click on a calendar cell.
        // Let's try forcing a click on the first visible calendar day cell to create a task? 
        // Or better, switch to Mobile Viewport to use the predictable Plus Button?
        // Let's stick to standard desktop. Maybe just click the body? No.
        
        // Hack: Let's find a valid button. The current App.tsx shows the Plus button is `md:hidden`. 
        // So on Desktop, user usually clicks on a day.
        // Let's click on the *first* day cell in the calendar.
        // Calendar cells usually have `role="button"` or similar. 
        // Let's target a generic day cell using a class selector if needed, or text.
        // We'll target the text of the current day (e.g., "15" or similar).
        
        // Better Strategy: Set Viewport to Mobile to use the explicit "+" button. It's safer.
        await page.setViewportSize({ width: 375, height: 812 });
        
        // Verify Mobile UI
        await expect(page.locator('h1')).toBeVisible();
        
        // Click the "+" button in the header
        await page.locator('button:has(svg.lucide-plus)').first().click();
        
        // Verify Modal Opened
        await expect(page.getByText('New Task')).toBeVisible();
        
        // Fill Details
        // Title is auto-generated/read-only. description is "Description".
        await page.getByPlaceholder('e.g. Deliver 50 packages...').fill('Automated Test Route');
        
        // Assignee: "Assignee" select box
        // We need to pick "Manager" (ourselves) or "Khalil"
        // Let's pick the current user for simplicity or just leave default if pre-selected.
        // Let's explicitly select "Manager" if possible.
        const assigneeSelect = page.locator('select').first(); // Crude selector, but usually first select is Assignee
        // Actually, looking at TaskModal code: 
        // 1. Customer Select (inside delivery route)
        // 2. Assignee ID (somewhere else?) - Let's check TaskModal again. 
        // Ah, TaskModal has Assignee select usually. 
        // Let's target by label "Assignee"
        await page.getByLabel('Assignee').selectOption({ label: 'Manager' });
        
        // Add a Customer Stop
        await page.getByLabel('Delivery Route').isVisible();
        // Select Customer
        await page.locator('select', { hasText: 'Select Customer' }).selectOption({ index: 1 }); // Select first available customer
        // Click "+" to add
        await page.locator('button:has(svg.lucide-plus)').last().click(); // The one next to customer select
        
        // Save
        await page.getByText('Save Task').click();
        
        // Verify Task appears on Calendar
        await expect(page.getByText('Automated Test Route')).toBeVisible();
        await expect(page.getByText('1 Stops')).toBeVisible();
        
        // --- 2. Complete Delivery ---
        
        // Open the Task again
        await page.getByText('Automated Test Route').click();
        
        // Verify Edit Modal Open
        await expect(page.getByText('Edit Task')).toBeVisible();
        
        // Check the checkbox for the first stop. 
        // The stop has a checkbox button.
        await page.locator('button:has(svg.lucide-square)').first().click();
        
        // Verify it turned into a check-square
        await expect(page.locator('svg.lucide-check-square')).toBeVisible();
        
        // Save (Complete)
        await page.getByText('Save Task').click();
        
        // Verify Status Badge changed to COMPLETED (usually green badge)
        // We can check text content of the task card on calendar
        await expect(page.locator('.bg-green-100.text-green-800', { hasText: 'COMPLETED' })).toBeVisible();
        
        
        // --- 3. Delete Task ---
        
        // Open Task Again
        await page.getByText('Automated Test Route').click();
        
        // Submit Delete (Trash icon)
        // It's usually a red button with trash icon
        await page.locator('button.bg-red-50.text-red-600').click();
        
        // Confirm Delete (Confirmation Modal)
        // "Are you sure you want to delete this task?"
        await expect(page.getByText('Delete Task')).toBeVisible(); // Modal Title
        await page.getByRole('button', { name: 'Delete', exact: true }).click();
        
        // Verify Task is Gone
        await expect(page.getByText('Automated Test Route')).not.toBeVisible();
    });
});
