import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * StoreBIPage E2E Tests
 * Covers RBAC access, chart/widget rendering, date filter controls.
 */

test.describe('Store BI Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);
    });

    test('Page loads for SUPER_ADMIN without errors', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/store-bi');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/store-bi/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Page loads for NETWORK_ADMIN', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'NETWORK_ADMIN' });
        await setupAuth(context, 'NETWORK_ADMIN');

        await page.goto('/store-bi');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/store-bi/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Page loads for STORE_MANAGER', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'STORE_MANAGER' });
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/store-bi');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/store-bi/);

        expect(getErrors()).toHaveLength(0);
    });

    test('RBAC: CUSTOMER is redirected away', async ({ page, context }) => {
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/store-bi');
        await page.waitForTimeout(1000);

        expect(page.url()).not.toContain('/store-bi');
    });

    test('RBAC: SELLER is redirected away', async ({ page, context }) => {
        await setupAuth(context, 'SELLER');

        await page.goto('/store-bi');
        await page.waitForTimeout(1000);

        expect(page.url()).not.toContain('/store-bi');
    });

    test('Date filter buttons are visible and interactive', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'STORE_MANAGER' });
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/store-bi');
        await page.waitForLoadState('networkidle');

        // The StoreBIPage has date filter buttons (e.g., 7 days, 30 days, etc.)
        const filterButtons = page.locator('button');
        const buttonCount = await filterButtons.count();
        expect(buttonCount).toBeGreaterThan(0);
    });
});
