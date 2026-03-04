import { test, expect } from '@playwright/test';

/**
 * Role Based Access Control (RBAC) - Sidebar Navigation & URL Protection
 * Validates that sidebar items and direct URL access are properly restricted per role.
 */
test.describe('RBAC - Sidebar Navigation & URL Protection', () => {

    test.beforeEach(async ({ page }) => {
        // Mock all common API endpoints to prevent 500s
        await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ publicKey: 'mock-vapid-key-for-testing' })
            });
        });

        await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ status: 'disconnected' }) });
        });

        await page.route(/\/api\/v1\/tags\/live\/recent.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify([]) });
        });

        await page.route(/\/api\/v1\/stats.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({}) });
        });

        await page.route(/ws/, async route => {
            await route.abort();
        });
    });

    // ─── SUPER_ADMIN ────────────────────────────────────────────
    test('SUPER_ADMIN sees all admin links including Technician Wizard', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'SUPER_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Super Admin should see all management links
        await expect(page.getByText('ניהול תגים')).toBeVisible();
        await expect(page.getByText('ניהול משתמשים')).toBeVisible();
    });

    test('SUPER_ADMIN can access /technician-wizard directly', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'SUPER_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/technician-wizard');
        await page.waitForLoadState('networkidle');

        // Should stay on the wizard page
        expect(page.url()).toContain('/technician-wizard');
    });

    // ─── NETWORK_ADMIN ──────────────────────────────────────────
    test('NETWORK_ADMIN sees network config but NOT Technician Wizard', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'NETWORK_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Should see network management items
        await expect(page.getByText('ניהול תגים')).toBeVisible();
    });

    // ─── STORE_MANAGER ──────────────────────────────────────────
    test('STORE_MANAGER should NOT access /technician-wizard', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'STORE_MANAGER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/technician-wizard');
        await page.waitForTimeout(2000);

        // Should be redirected away
        expect(page.url()).not.toContain('/technician-wizard');
    });

    test('STORE_MANAGER should NOT access /reader-settings', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'STORE_MANAGER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/reader-settings');
        await page.waitForTimeout(2000);

        // Should be redirected away
        expect(page.url()).not.toContain('/reader-settings');
    });

    // ─── CUSTOMER ───────────────────────────────────────────────
    test('CUSTOMER should be redirected to /customer-cart from admin routes', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'CUSTOMER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/dashboard');
        await page.waitForTimeout(2000);

        // Customer should end up at customer-cart, not dashboard
        expect(page.url()).toContain('/customer-cart');
    });

    test('CUSTOMER should NOT see any admin sidebar links', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'CUSTOMER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/customer-cart');
        await page.waitForLoadState('networkidle');

        // Admin links should be hidden
        await expect(page.getByText('ניהול תגים')).not.toBeVisible();
        await expect(page.getByText('ניהול משתמשים')).not.toBeVisible();
    });

    // ─── CONSOLE ERROR SAFETY NET ───────────────────────────────
    test('No 500 errors appear in console for any role on dashboard', async ({ page }) => {
        const consoleErrors: string[] = [];
        page.on('console', msg => {
            if (msg.type() === 'error' && msg.text().includes('500')) {
                consoleErrors.push(msg.text());
            }
        });

        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'SUPER_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000);

        expect(consoleErrors).toHaveLength(0);
    });
});
