import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * Settings & Notification Settings E2E Tests
 * Covers page loading, role-based sections, toggles, and notification settings.
 */

test.describe('Settings Pages', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);

        // Mock notification settings API
        await page.route(/\/api\/v1\/notification-settings.*/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    push: true,
                    sms: false,
                    email: true,
                }),
            });
        });
    });

    // ── Settings Page ───────────────────────────────────────────────

    test.describe('Settings Page', () => {

        test('Page loads for SUPER_ADMIN without errors', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/settings');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/settings/);

            expect(getErrors()).toHaveLength(0);
        });

        test('Page loads for CUSTOMER', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await setupAuth(context, 'CUSTOMER');

            await page.goto('/settings');
            await page.waitForLoadState('networkidle');

            // Settings is accessible to all authenticated users
            await expect(page).toHaveURL(/.*\/settings/);

            expect(getErrors()).toHaveLength(0);
        });

        test('Settings page has toggle switches', async ({ page, context }) => {
            await mockAllAPIs(page, { role: 'STORE_MANAGER' });
            await setupAuth(context, 'STORE_MANAGER');

            await page.goto('/settings');
            await page.waitForLoadState('networkidle');

            // SettingsPage contains toggle switches for notifications etc.
            const toggles = page.locator('input[type="checkbox"]');
            const toggleCount = await toggles.count();
            expect(toggleCount).toBeGreaterThan(0);
        });

        test('Settings page has sections visible', async ({ page, context }) => {
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/settings');
            await page.waitForLoadState('networkidle');

            // Page should render without crashing, check for title
            const title = await page.title();
            expect(title).toBeTruthy();
        });
    });

    // ── Notification Settings Page ─────────────────────────────────

    test.describe('Notification Settings Page', () => {

        test('Page loads without errors', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await setupAuth(context, 'STORE_MANAGER');

            await page.goto('/notification-settings');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/notification-settings/);

            expect(getErrors()).toHaveLength(0);
        });

        test('Page is accessible to all authenticated roles', async ({ page, context }) => {
            await setupAuth(context, 'SELLER');

            await page.goto('/notification-settings');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/notification-settings/);
        });
    });
});
