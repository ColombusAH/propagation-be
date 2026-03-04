import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * CatalogPage E2E Tests
 * Covers page load, search functionality, empty state, and product grid.
 */

test.describe('Catalog Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);
    });

    test('Page loads without errors for authenticated user', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/catalog');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/catalog/);
        // Title uses i18n key catalog.title — in Hebrew it renders as "קטלוג מוצרים"
        await expect(page.getByText(/קטלוג מוצרים|Product Catalog/i)).toBeVisible();

        expect(getErrors()).toHaveLength(0);
    });

    test('Search input is visible and interactive', async ({ page, context }) => {
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/catalog');
        await page.waitForLoadState('networkidle');

        const searchInput = page.locator('input[type="text"]');
        await expect(searchInput).toBeVisible();

        await searchInput.fill('test product');
        await expect(searchInput).toHaveValue('test product');
    });

    test('Empty state shown when no products match search', async ({ page, context }) => {
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/catalog');
        await page.waitForLoadState('networkidle');

        // The store is empty by default (no products loaded), so EmptyState should show
        // OR if products are preloaded, search for something that won't match
        const searchInput = page.locator('input[type="text"]');
        await searchInput.fill('xyznonexistent');

        await page.waitForTimeout(500);

        // Should see the empty state component
        const emptyState = page.getByText(/search_off|לא נמצאו/i).or(
            page.locator('[class*="EmptyState"]')
        );
        await expect(emptyState.first()).toBeVisible();
    });

    test('CUSTOMER can access catalog page', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/catalog');
        await page.waitForLoadState('networkidle');

        // Catalog is accessible to all roles
        await expect(page).toHaveURL(/.*\/catalog/);

        expect(getErrors()).toHaveLength(0);
    });
});
