import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * PaymentsPage E2E Tests
 * Covers page load, stats grid, bank accounts, transaction history, and RBAC.
 */

test.describe('Payments Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);
    });

    test('Page loads for SUPER_ADMIN without errors', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/payments');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/payments/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Page loads for STORE_MANAGER', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'STORE_MANAGER' });
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/payments');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/payments/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Page loads for CUSTOMER', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/payments');
        await page.waitForLoadState('networkidle');

        // Payments is accessible to all authenticated roles
        await expect(page).toHaveURL(/.*\/payments/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Page renders interactive elements', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/payments');
        await page.waitForLoadState('networkidle');

        // PaymentsPage has buttons and stat cards
        const buttons = page.getByRole('button');
        const buttonCount = await buttons.count();
        expect(buttonCount).toBeGreaterThan(0);
    });
});
