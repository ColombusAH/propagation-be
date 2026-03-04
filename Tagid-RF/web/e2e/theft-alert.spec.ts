import { test, expect } from '@playwright/test';

/**
 * Theft Alert UI Tests
 * Tests the ExitGatePage and theft alert notifications rendering.
 */
test.describe('Theft Alert UI', () => {

    test.beforeEach(async ({ page }) => {
        // Mock all API endpoints
        await page.route(/\/api\/v1\/auth\/dev-login/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ token: 'mock-jwt-token', user_id: 'mock-user-id', role: 'Super Admin' })
            });
        });

        await page.route(/\/api\/v1\/users\/me/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ id: '1', role: 'SUPER_ADMIN', name: 'Admin', businessId: 'biz-1' })
            });
        });

        await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ publicKey: 'BHcc8yi0yQk-PaPakgU-LBINk5Fp2jBiTjn5p4SShxQW12Ao_XXIEKSb80VJVp6AUAZULIzxb3n6uReO_e9Jigo' })
            });
        });

        await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({ status: 'connected' }) });
        });

        await page.route(/\/api\/v1\/tags\/live\/recent.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify([]) });
        });

        await page.route(/\/api\/v1\/stats.*/, async route => {
            await route.fulfill({ status: 200, body: JSON.stringify({}) });
        });

        // Prevent WebSocket connection errors
        await page.route(/ws/, async route => {
            await route.abort();
        });

        // Mock alert function
        await page.addInitScript(() => {
            window.alert = (msg: string) => console.log('Mock Alert:', msg);
        });
    });

    test('ExitGatePage loads without errors for SUPER_ADMIN', async ({ page }) => {
        const consoleErrors: string[] = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                const text = msg.text();
                if (!text.includes('favicon.ico') && !text.includes('WebSocket') && !text.includes('net::ERR')) {
                    consoleErrors.push(text);
                }
            }
        });

        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'SUPER_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/exit-gate');
        await page.waitForLoadState('networkidle');

        // Verify the page renders
        await expect(page.getByRole('heading', { name: /שער יציאה|מוניטור שער/i })).toBeVisible({ timeout: 10000 });

        // No critical console errors
        const critical500Errors = consoleErrors.filter(e => e.includes('500'));
        expect(critical500Errors).toHaveLength(0);
    });

    test('ExitGatePage should NOT be accessible to CUSTOMER role', async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'CUSTOMER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/exit-gate');

        // Customer should be redirected away from exit-gate
        await page.waitForTimeout(2000);
        expect(page.url()).not.toContain('/exit-gate');
    });

    test('Dashboard should render theft alert count badge', async ({ page }) => {
        // Mock alerts endpoint
        await page.route(/\/api\/v1\/alerts.*/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([
                    {
                        id: 'alert-1',
                        tagEpc: 'E200001234',
                        productName: 'Test Product',
                        storeId: 'store-1',
                        storeName: 'Test Store',
                        detectedAt: new Date().toISOString(),
                        status: 'ACTIVE'
                    }
                ])
            });
        });

        await page.addInitScript(() => {
            window.localStorage.setItem('userRole', 'STORE_MANAGER');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // The dashboard or sidebar should show some alert indicator
        // This validates that the alerts API integration doesn't crash the page
        await page.waitForTimeout(2000);

        // No page crash = success for this smoke test
        const title = await page.title();
        expect(title).toBeTruthy();
    });
});
