import { test, expect } from '@playwright/test';
import { mockAllAPIs, setupAuth, expectNoConsoleErrors } from './helpers';

/**
 * TransactionsPage E2E Tests
 * Covers RBAC access, filter controls, analytics summary, empty state, and export.
 */

test.describe('Transactions Page', () => {

    test.beforeEach(async ({ page }) => {
        await mockAllAPIs(page, { role: 'STORE_MANAGER' });
    });

    // ── RBAC ────────────────────────────────────────────────────────

    test('RBAC: STORE_MANAGER can access transactions', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/transactions');
        await page.waitForLoadState('networkidle');

        await expect(page).toHaveURL(/.*\/transactions/);
        // Page title
        await expect(page.getByText('ניהול טרנזקציות')).toBeVisible();

        expect(getErrors()).toHaveLength(0);
    });

    test('RBAC: CUSTOMER is redirected away from transactions', async ({ page, context }) => {
        await setupAuth(context, 'CUSTOMER');

        await page.goto('/transactions');
        await page.waitForTimeout(1000);

        // Customer should be redirected to customer-cart
        expect(page.url()).not.toContain('/transactions');
    });

    test('RBAC: SELLER is redirected away from transactions', async ({ page, context }) => {
        await setupAuth(context, 'SELLER');

        await page.goto('/transactions');
        await page.waitForTimeout(1000);

        // Seller should be redirected to dashboard
        expect(page.url()).not.toContain('/transactions');
    });

    // ── UI Elements ─────────────────────────────────────────────────

    test('SUPER_ADMIN sees filter controls and analytics summary', async ({ page, context }) => {
        const getErrors = expectNoConsoleErrors(page);
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/transactions');
        await page.waitForLoadState('networkidle');

        // Analytics cards should be visible for admin roles
        await expect(page.getByText('סה"כ הכנסות')).toBeVisible();
        await expect(page.getByText('עסקאות הושלמו')).toBeVisible();
        await expect(page.getByText('ממתינות לאישור')).toBeVisible();
        await expect(page.getByText('עסקאות שנכשלו')).toBeVisible();

        // Filter controls — use labels (exact match) to avoid ambiguity with option text
        await expect(page.getByText('חיפוש', { exact: true })).toBeVisible();
        await expect(page.getByText('סטטוס', { exact: true })).toBeVisible();
        await expect(page.getByText('ספק תשלום', { exact: true })).toBeVisible();
        await expect(page.getByText('נוצר על ידי', { exact: true })).toBeVisible();

        // Export button (admin has export permission)
        await expect(page.getByText('ייצוא CSV')).toBeVisible();

        expect(getErrors()).toHaveLength(0);
    });

    test('Empty state is shown when no transactions exist', async ({ page, context }) => {
        await setupAuth(context, 'STORE_MANAGER');

        await page.goto('/transactions');
        await page.waitForLoadState('networkidle');

        await expect(page.getByText('אין עסקאות במערכת')).toBeVisible();
    });

    test('Filter controls are interactive', async ({ page, context }) => {
        await mockAllAPIs(page, { role: 'SUPER_ADMIN' });
        await setupAuth(context, 'SUPER_ADMIN');

        await page.goto('/transactions');
        await page.waitForLoadState('networkidle');

        // Search input
        const searchInput = page.getByPlaceholder('מספר טרנזקציה או לקוח...');
        await expect(searchInput).toBeVisible();
        await searchInput.fill('test search');
        await expect(searchInput).toHaveValue('test search');

        // Clear button resets filters
        const clearButton = page.getByText('נקה');
        await expect(clearButton).toBeVisible();
        await clearButton.click();
        await expect(searchInput).toHaveValue('');
    });
});
