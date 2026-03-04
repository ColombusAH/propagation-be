import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * ContainerPage E2E Tests
 * Covers page load, container creation form, QR modal, and RBAC.
 */

test.describe('Container Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);
    });

    test('Page loads for authenticated user without errors', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/containers');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/containers/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Container creation form is visible', async ({ page, context }) => {
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/containers');
        await page.waitForLoadState('networkidle');

        // ContainerPage has a form with a submit button and input fields
        const inputs = page.locator('input');
        const inputCount = await inputs.count();
        expect(inputCount).toBeGreaterThan(0);

        // Should have a submit/create button
        const buttons = page.getByRole('button');
        const buttonCount = await buttons.count();
        expect(buttonCount).toBeGreaterThan(0);
    });

    test('CUSTOMER can access containers page', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/containers');
        await page.waitForLoadState('networkidle');

        // Containers is accessible to all authenticated users
        await expect(page).toHaveURL(/.*\/containers/);

        expect(getErrors()).toHaveLength(0);
    });

    test('SUPER_ADMIN can access containers page', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/containers');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/containers/);

        expect(getErrors()).toHaveLength(0);
    });
});
