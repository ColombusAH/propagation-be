import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * Push Notification E2E Tests
 *
 * Validates:
 * - Dashboard resilience to VAPID / RFID 500 errors
 * - RFID status endpoint integration
 * - NotificationsPage rendering & RBAC
 * - NotificationSettingsPage rendering & RBAC
 * - PushNotificationButton visibility per role
 */
test.describe('Push Notifications', () => {
    let getErrors: () => string[];

    test.beforeEach(async ({ page, context }) => {
        getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');
    });

    test.afterEach(async () => {
        const errors = getErrors();
        expect(errors, `Unexpected console errors: ${errors.join(', ')}`).toHaveLength(0);
    });

    // ── Dashboard smoke tests ──────────────────────────────────────────

    test('Dashboard loads correctly with all APIs mocked', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const title = await page.title();
        expect(title).toBeTruthy();
        await expect(page).toHaveURL(/\/(dashboard)?$/);
        await expect(page.getByRole('heading', { name: /לוח בקרה/ })).toBeVisible();
    });

    // ── VAPID error resilience ─────────────────────────────────────────

    test('VAPID 500 error does not crash the page', async ({ page }) => {
        // Override only the VAPID route to return 500
        await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
            await route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ detail: 'VAPID_PUBLIC_KEY not configured' }),
            });
        });

        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Page should still be functional even when VAPID returns 500
        const title = await page.title();
        expect(title).toBeTruthy();
        await expect(page).toHaveURL(/\/(dashboard)?$/);
    });

    // ── RFID status integration ────────────────────────────────────────

    test('RFID scan status endpoint is called on dashboard', async ({ page }) => {
        const [response] = await Promise.all([
            page.waitForResponse(resp => resp.url().includes('rfid-scan/status'), { timeout: 10000 }),
            page.goto('/dashboard'),
        ]);

        expect(response.status()).toBe(200);
    });

    test('RFID 500 error does not crash the dashboard', async ({ page }) => {
        // Override only the RFID route to return 500
        await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
            await route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ detail: 'Scanner unavailable' }),
            });
        });

        await page.goto('/dashboard');
        await page.waitForLoadState('networkidle');

        const title = await page.title();
        expect(title).toBeTruthy();
        await expect(page).toHaveURL(/.*\/dashboard/);
    });

    // ── NotificationsPage ──────────────────────────────────────────────

    test('NotificationsPage renders for staff', async ({ page }) => {
        await page.goto('/notifications');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { name: 'התראות' })).toBeVisible();
        // Empty-state text (no notifications by default)
        await expect(page.getByText('אין התראות חדשות')).toBeVisible();
    });

    test('NotificationsPage blocks CUSTOMER access', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'CUSTOMER' });
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/notifications');
        await page.waitForLoadState('networkidle');

        await expect(page.getByText('אין גישה')).toBeVisible();
    });

    // ── NotificationSettingsPage ───────────────────────────────────────

    test('NotificationSettingsPage renders for SUPER_ADMIN', async ({ page }) => {
        await page.goto('/notification-settings');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { name: 'הגדרות התראות' })).toBeVisible();
        // Preferences table header should be present
        await expect(page.getByText('סוגי התראות')).toBeVisible();
    });

    test('NotificationSettingsPage shows store filter for chain admin', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'NETWORK_ADMIN' });
        await setupAuth(context, 'NETWORK_ADMIN');

        await page.goto('/notification-settings');
        await page.waitForLoadState('networkidle');

        await expect(page.getByText('סינון לפי חנות')).toBeVisible();
    });

    test('NotificationSettingsPage blocks CUSTOMER access', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'CUSTOMER' });
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/notification-settings');
        await page.waitForLoadState('networkidle');

        await expect(page.getByText('אין גישה')).toBeVisible();
    });

    // ── PushNotificationButton ─────────────────────────────────────────

    test('PushNotificationButton is visible on dashboard for SELLER', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'SELLER' });
        await setupAuth(context, 'SELLER');

        await page.goto('/dashboard');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('main').getByRole('button', { name: /הפעל התראות/ })).toBeVisible();
    });
});
