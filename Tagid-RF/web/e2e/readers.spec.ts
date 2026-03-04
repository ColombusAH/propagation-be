import { test, expect } from '@playwright/test';

/**
 * Mocked E2E tests for Multi-Reader Management
 */

test.describe('Multi-Reader Management', () => {

    test.beforeEach(async ({ page }) => {
        // Log page errors
        page.on('pageerror', err => console.log(`PAGE ERROR: ${err.message}`));

        // Mock Login as SUPER_ADMIN (has visibility into readers sidebar + dashboard readers)
        await page.route(/\/api\/v1\/auth\/dev-login/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    token: 'mock-jwt-token',
                    user_id: 'mock-admin',
                    role: 'SUPER_ADMIN'
                })
            });
        });

        await page.route(/\/api\/v1\/users\/me/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    id: 'mock-admin',
                    email: 'admin@example.com',
                    name: 'Admin',
                    role: 'SUPER_ADMIN',
                    businessId: 'mock-biz'
                })
            });
        });

        // Mock 2 Readers for Dashboard and Readers page
        await page.route(/\/api\/v1\/readers/, async route => {
            if (route.request().method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    body: JSON.stringify([
                        { id: 'reader-1', name: 'Gate 1', ip_address: '192.168.1.100', location: 'Entrance', type: 'GATE', status: 'ONLINE', store_id: null, qr_code: null },
                        { id: 'reader-2', name: 'Bath 1', ip_address: '192.168.1.101', location: 'Backroom', type: 'BATH', status: 'ONLINE', store_id: null, qr_code: 'abc' }
                    ])
                });
            } else {
                await route.continue();
            }
        });

        // Mock statuses endpoint
        await page.route(/\/api\/v1\/rfid-scan\/statuses/, async route => {
            await route.fulfill({
                status: 200,
                body: JSON.stringify({
                    'reader-1': { is_connected: true, is_scanning: false, reader_ip: '192.168.1.100', reader_port: 4001 },
                    'reader-2': { is_connected: false, is_scanning: false, reader_ip: '192.168.1.101', reader_port: 4001 }
                })
            });
        });

        // Mock other needed endpoints
        await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ status: 'disconnected' }) });
        });
        await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ public_key: 'mock-key' }) });
        });
        await page.route(/\/api\/v1\/tags\/live\/recent.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify([]) });
        });
        await page.route(/\/api\/v1\/stats.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({}) });
        });

        // Suppress WebSocket errors
        await page.route(/ws/, async route => {
            await route.abort();
        });

        // Login
        await page.goto('/login');
        await page.getByText('מנהל על').click();
        await page.getByRole('button', { name: /התחבר כ/ }).click();
        await page.waitForURL(/.*\/dashboard/);
    });

    test('Dashboard displays multiple reader cards', async ({ page }) => {
        await expect(page).toHaveURL(/.*\/dashboard/);

        // Each reader name should be visible as a separate element
        await expect(page.getByText('Gate 1')).toBeVisible();
        await expect(page.getByText('Bath 1')).toBeVisible();
    });

    test('Dashboard shows connection status per reader', async ({ page }) => {
        // 'מחובר' for Gate 1 (connected) and 'לא מחובר' for Bath 1 (disconnected)
        const connectedIndicators = page.getByText('מחובר');
        await expect(connectedIndicators.first()).toBeVisible();

        const disconnectedIndicators = page.getByText('לא מחובר');
        await expect(disconnectedIndicators.first()).toBeVisible();
    });

    test('ReadersManagementPage is accessible via sidebar and shows reader list', async ({ page }) => {
        // Click sidebar link
        await page.getByText('ניהול קוראים').click();
        await expect(page).toHaveURL(/.*\/readers/);

        // Verify both reader names appear
        await expect(page.getByText('Gate 1')).toBeVisible();
        await expect(page.getByText('192.168.1.100')).toBeVisible();
        await expect(page.getByText('Bath 1')).toBeVisible();
        await expect(page.getByText('192.168.1.101')).toBeVisible();
    });

    test('ReadersManagementPage opens create modal', async ({ page }) => {
        await page.goto('/readers');
        await expect(page).toHaveURL(/.*\/readers/);

        // Click the add reader button using role to be specific
        await page.getByRole('button').filter({ hasText: 'הוסף קורא' }).first().click();

        // Modal title should appear
        await expect(page.getByText('הוסף קורא חדש')).toBeVisible();

        // Look for modal form labels
        await expect(page.getByText('שם *')).toBeVisible();
        await expect(page.getByText('כתובת IP *')).toBeVisible();
    });

});
