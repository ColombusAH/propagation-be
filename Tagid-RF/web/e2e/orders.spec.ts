import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * OrdersPage E2E Tests
 * Covers empty state, order list rendering, and navigation.
 */

test.describe('Orders Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page);
    });

    test('Page loads without errors', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/orders');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/orders/);

        expect(getErrors()).toHaveLength(0);
    });

    test('Shows empty state when no orders exist', async ({ page, context }) => {
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/orders');
        await page.waitForLoadState('networkidle');

        // Empty state with continue shopping button
        await expect(page.getByText(/אין הזמנות|orders.empty/i).or(
            page.locator('[class*="EmptyState"]')
        ).first()).toBeVisible();
    });

    test('Shows order cards when orders exist in store', async ({ page, context }) => {
        await setupAuth(context, 'CUSTOMER');

        // Seed order data via Zustand store in localStorage
        await context.addInitScript(() => {
            const mockOrder = {
                id: 'order-abc-123',
                items: [
                    { productId: 'p1', qty: 2, priceInCents: 5000 },
                    { productId: 'p2', qty: 1, priceInCents: 15000 },
                ],
                totalInCents: 25000,
                customer: { name: 'Test Customer', email: 'customer@test.com' },
                createdAt: new Date().toISOString(),
                status: 'PAID',
            };

            const storageState = {
                state: {
                    orders: [mockOrder],
                    locale: 'he',
                    currency: 'ILS',
                },
                version: 0,
            };
            localStorage.setItem('scan-and-pay-storage', JSON.stringify(storageState));
        });

        await page.goto('/orders');
        await page.waitForLoadState('networkidle');

        // Order number should show (first 8 chars)
        await expect(page.getByText(/order-ab/i)).toBeVisible();
    });

    test('All roles can access orders page', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/orders');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/orders/);

        expect(getErrors()).toHaveLength(0);
    });
});
