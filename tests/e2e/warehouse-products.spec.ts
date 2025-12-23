import { test, expect } from '@playwright/test';
import { format } from 'date-fns';

test.describe('Warehouse & Product Management', () => {
    test.beforeEach(async ({ page }) => {
        // 1. Login as Manager
        await page.goto('/');
        await expect(page.locator('text=Sign In').first()).toBeVisible();
        await page.fill('input[type="email"]', 'manager@thewarehouse.com');
        await page.fill('input[type="password"]', 'Felfel7elo');
        await page.click('button:has-text("Sign In")');

        // 2. Verify Dashboard access
        await expect(page.locator('text=Delivery Calendar').first()).toBeVisible();
    });

    test('should manage products', async ({ page }) => {
        // 1. Expand Inventory Menu if needed and click Products
        // Note: Inventory might be collapsed by default or state persisted.
        // We'll try to find the Products link directly, if not, click Inventory first.

        // Check if Products link is visible, if not click Inventory.
        // Since playright auto-retries, we can try to click Inventory then Products.
        // Or better, just click Inventory then Products to be safe if it toggles.
        // However, if we blindly click Inventory it might collapse it if open.
        // Let's assume consistent state or check visibility.

        const productsLink = page.getByRole('button', { name: 'Products' });
        if (!(await productsLink.isVisible())) {
            await page.getByRole('button', { name: 'Inventory' }).click();
        }
        await productsLink.click();

        // 2. Verify Page Header
        await expect(page.getByRole('heading', { name: 'Product Catalog' })).toBeVisible();

        // 3. Add a new Product
        await page.getByRole('button', { name: 'Add Product' }).click();

        // Fill Form
        const testProductName = `Test Product ${Date.now()}`;
        await page.getByLabel('Product Name').fill(testProductName);
        await page.getByLabel('Category').fill('Test Category');
        await page.getByLabel('Price').fill('10.50');
        await page.getByLabel('Unit').selectOption('box');
        await page.getByLabel('Quantity').fill('100');

        // Save
        await page.click('button:has-text("Create Product")');

        // 4. Verify in List
        await expect(page.locator(`text=${testProductName}`)).toBeVisible();
    });

    test('should access warehouse view', async ({ page }) => {
        // Navigate to Warehouse
        const warehouseLink = page.getByRole('button', { name: 'Warehouse' });
        if (!(await warehouseLink.isVisible())) {
            await page.getByRole('button', { name: 'Inventory' }).click();
        }
        await warehouseLink.click();

        // Verify Title (Level 2 to target the content header, ignoring app header)
        await expect(page.getByRole('heading', { name: 'Warehouse Manifest', level: 2 })).toBeVisible();

        // Verify Tabs
        await expect(page.getByRole('button', { name: 'Picking Manifest' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Loading Plan' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Inventory' })).toBeVisible();

        // Verify Stats Cards
        await expect(page.locator('text=Pending Routes')).toBeVisible();
    });
});
