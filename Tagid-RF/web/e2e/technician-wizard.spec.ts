import { test, expect } from '@playwright/test';

test.describe('Technician Wizard Flow', () => {

    test.beforeEach(async ({ page, context }) => {
        // Set up auth state as SUPER_ADMIN to access the wizard
        await context.addInitScript(() => {
            window.localStorage.setItem('userRole', 'SUPER_ADMIN');
            window.localStorage.setItem('authToken', 'mock-token');
        });

        page.on('console', msg => {
            if (msg.type() === 'error') {
                const text = msg.text();
                // ignore generic errors like favicon or specific websocket failures
                if (!text.includes('favicon.ico') && !text.includes('WebSocket')) {
                    console.log(`Console Error in Technician Wizard: ${text}`);
                }
            }
        });
    });

    test('Should complete the technician wizard steps successfully', async ({ page }) => {
        // Go to technician wizard directly
        await page.goto('/technician-wizard');

        // Check header
        await expect(page.getByRole('heading', { name: /אשף התקנת/i })).toBeVisible();

        // Step 1: Select Store
        await expect(page.getByText(/בחר חנות להתקנה/i)).toBeVisible();
        await page.getByRole('button', { name: /הבא/i }).click(); // assuming mock data or skip

        // Step 2: Configure Hardware IP
        await expect(page.getByText(/הגדרת IP של קורא/i)).toBeVisible();
        await page.getByRole('button', { name: /הבא/i }).click();

        // Step 3: Diagnostics
        await expect(page.getByText(/בדיקת חומרה/i)).toBeVisible();
        await expect(page.getByRole('button', { name: /בדיקת טווח/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /בדיקת צפצוף שער/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /בדיקת פוש/i })).toBeVisible();

        await page.getByRole('button', { name: /הבא/i }).click();

        // Step 4: Sign off
        await expect(page.getByText(/אישור וסיום/i)).toBeVisible();
        await page.getByRole('button', { name: /סיום התקנה/i }).click();

        // Wait for potential navigation or completion state
        await expect(page.getByText(/התקנה הושלמה בהצלחה/i).or(page.getByRole('heading', { name: /לוח בקרה/i }))).toBeVisible({ timeout: 10000 });
    });
});
