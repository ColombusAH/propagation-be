import { test, expect } from '@playwright/test';

/**
 * Bath Cart and Customer Context Flow
 * Tests that dynamic routes like /scan/:storeId handle context properly,
 * and that BathSetupPage manages readers without crashing.
 */
test.describe('Bath Cart and Customer Cart Flow', () => {
    test.beforeEach(async ({ page }) => {
        // Mock default stats/live endpoints to prevent 500s/error noise
        await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ publicKey: 'mock' }) });
        });
        await page.route(/\/api\/v1\/stats.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({}) });
        });
        await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ status: 'disconnected' }) });
        });
        await page.route(/\/api\/v1\/auth\/verify-scan.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ storeId: 'mock-store-1', name: 'Mock Store' }) });
        });
    });

    test('Store Manager can view Bath Setup and inventory list', async ({ page, context }) => {
        await context.addInitScript(() => {
            window.localStorage.setItem('userRole', 'STORE_MANAGER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        // Mock readers endpoint for the setup page
        await page.route(/\/api\/v1\/readers.*/, async route => {
            await route.fulfill({
                status: 200, body: JSON.stringify([
                    { id: 'reader-1', name: 'Bath Scanner 1', ipAddress: '192.168.1.100', type: 'BATH', storeId: 'mock-store-1' }
                ])
            });
        });

        await page.goto('/bath-setup');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { name: /הגדרת אמבט קניות|אמבט/i })).toBeVisible();
        await expect(page.getByText(/קוראים זמינים|Reader/i)).toBeVisible();
        await expect(page.getByText(/Bath Scanner 1|192.168.1.100/i)).toBeVisible(); // Check mocked data
    });

    test('Customer scanning dynamic /scan/:storeId populates context without crashing', async ({ page, context }) => {
        await context.addInitScript(() => {
            window.localStorage.setItem('userRole', 'CUSTOMER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        const consoleErrors: string[] = [];
        page.on('console', msg => {
            if (msg.type() === 'error' && !msg.text().includes('favicon')) {
                consoleErrors.push(msg.text());
            }
        });

        // Navigate to a dynamic route like a customer scanning a store QR
        await page.goto('/scan/store_abc123');
        await page.waitForLoadState('networkidle');

        // Verify the app did not crash
        const title = await page.title();
        expect(title).toBeTruthy();

        // Expect to see the customer cart or scanning interface
        await expect(page.getByRole('heading', { name: /עגלת קניות|סריקת מוצר/i }).first()).toBeVisible({ timeout: 10000 });

        // Ensure no fatal 500s or native render crashes form state
        const has500Error = consoleErrors.some(err => err.includes('500'));
        expect(has500Error).toBeFalsy();
    });

    test('Customer can interact with manual scanner input fallback', async ({ page, context }) => {
        await context.addInitScript(() => {
            window.localStorage.setItem('userRole', 'CUSTOMER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/customer-cart');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('button', { name: /סרוק מוצר או אמבט|סרוק/i }).first()).toBeVisible();
        await page.getByRole('button', { name: /סרוק מוצר או אמבט|סרוק/i }).first().click();

        // Wait to make sure there are no rendering errors when CameraView loads
        await page.waitForTimeout(1000);

        // Look for camera permission error or manual input fallback
        const scannerText = page.getByText(/הזנה ידנית/i).or(page.locator('.material-symbols-outlined', { hasText: 'photo_camera' }));
        await expect(scannerText.first()).toBeVisible();
    });
});
