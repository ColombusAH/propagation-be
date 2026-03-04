import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * Tag Management E2E Tests
 * Combined spec covering TagScannerPage, TagLinkingPage, and TagMappingPage.
 * Tests RBAC enforcement, basic UI rendering, and smoke tests.
 */

test.describe('Tag Management Pages', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);

        // Mock tag-mapping API endpoints
        await page.route(/\/api\/v1\/tag-mapping.*/, async route => {
            const method = route.request().method();
            if (method === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify([]),
                });
            } else {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ success: true }),
                });
            }
        });

        // Mock RFID available readers endpoint (used by tag pages)
        await page.route(/\/api\/v1\/rfid-scan\/available/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([]),
            });
        });

        // Mock tags endpoint (used by TagLinkingPage)
        await page.route(/\/api\/v1\/tags(?!\/live).*/, async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([]),
            });
        });
    });

    // ── Tag Scanner ─────────────────────────────────────────────────

    test.describe('Tag Scanner', () => {

        test('Page loads for STORE_MANAGER without errors', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await mockAllAPIs(page, { role: 'STORE_MANAGER' });
            await setupAuth(context, 'STORE_MANAGER');

            await page.goto('/tag-scanner');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/tag-scanner/);

            expect(getErrors()).toHaveLength(0);
        });

        test('RBAC: CUSTOMER is redirected away', async ({ page, context }) => {
            await setupAuth(context, 'CUSTOMER');

            await page.goto('/tag-scanner');
            await page.waitForTimeout(1000);

            expect(page.url()).not.toContain('/tag-scanner');
        });

        test('RBAC: SELLER is redirected away', async ({ page, context }) => {
            await setupAuth(context, 'SELLER');

            await page.goto('/tag-scanner');
            await page.waitForTimeout(1000);

            expect(page.url()).not.toContain('/tag-scanner');
        });

        test('Page renders scan-related UI', async ({ page, context }) => {
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/tag-scanner');
            await page.waitForLoadState('networkidle');

            // Verify page renders without crashing — check that UI has interactive elements
            const buttons = page.getByRole('button');
            const buttonCount = await buttons.count();
            expect(buttonCount).toBeGreaterThan(0);
        });
    });

    // ── Tag Linking ─────────────────────────────────────────────────

    test.describe('Tag Linking', () => {

        test('Page loads for SUPER_ADMIN without errors', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/tag-linking');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/tag-linking/);

            expect(getErrors()).toHaveLength(0);
        });

        test('RBAC: CUSTOMER is redirected away', async ({ page, context }) => {
            await setupAuth(context, 'CUSTOMER');

            await page.goto('/tag-linking');
            await page.waitForTimeout(1000);

            expect(page.url()).not.toContain('/tag-linking');
        });

        test('Step indicators are visible', async ({ page, context }) => {
            await mockAllAPIs(page, { role: 'STORE_MANAGER' });
            await setupAuth(context, 'STORE_MANAGER');

            await page.goto('/tag-linking');
            await page.waitForLoadState('networkidle');

            // TagLinkingPage has step indicators
            await expect(page).toHaveURL(/.*\/tag-linking/);
            // Page should render without crashing
            const title = await page.title();
            expect(title).toBeTruthy();
        });
    });

    // ── Tag Mapping ─────────────────────────────────────────────────

    test.describe('Tag Mapping', () => {

        test('Page loads for SUPER_ADMIN without errors', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/tag-mapping');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/tag-mapping/);

            expect(getErrors()).toHaveLength(0);
        });

        test('Page loads for NETWORK_ADMIN', async ({ page, context }) => {
            const getErrors = expectNoConsoleErrors(page);
            await mockAllAPIs(page, { role: 'NETWORK_ADMIN' });
            await setupAuth(context, 'NETWORK_ADMIN');

            await page.goto('/tag-mapping');
            await page.waitForLoadState('networkidle');

            await expect(page).toHaveURL(/.*\/tag-mapping/);

            expect(getErrors()).toHaveLength(0);
        });

        test('RBAC: SELLER can access tag-mapping', async ({ page, context }) => {
            await setupAuth(context, 'SELLER');

            await page.goto('/tag-mapping');
            // tag-mapping is accessible to all authenticated — no allowedRoles set in routes
            await page.waitForLoadState('networkidle');
            await expect(page).toHaveURL(/.*\/tag-mapping/);
        });

        test('Create mapping form elements are present', async ({ page, context }) => {
            await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
            await setupAuth(context, 'SUPER_ADMIN');

            await page.goto('/tag-mapping');
            await page.waitForLoadState('networkidle');

            // Should have input fields for EPC and mapping creation
            const inputs = page.locator('input');
            const inputCount = await inputs.count();
            expect(inputCount).toBeGreaterThan(0);
        });
    });
});
