import { Page, BrowserContext } from '@playwright/test';

/**
 * Shared E2E Test Helpers
 * Reusable mock setup, auth utilities, and console error listeners.
 */

export type UserRole = 'SUPER_ADMIN' | 'NETWORK_ADMIN' | 'STORE_MANAGER' | 'SELLER' | 'CUSTOMER';

/** Hebrew display names for the dev-login role selection UI */
export const ROLE_LABELS: Record<UserRole, string> = {
    SUPER_ADMIN: 'מנהל על',
    NETWORK_ADMIN: 'מנהל רשת',
    STORE_MANAGER: 'מנהל חנות',
    SELLER: 'מוכר',
    CUSTOMER: 'לקוח',
};

/**
 * Set up all standard API route mocks so tests run without a backend.
 * Call this in `beforeEach` before navigating.
 */
export async function mockAllAPIs(page: Page, overrides?: { role?: UserRole }) {
    const role = overrides?.role ?? 'SUPER_ADMIN';

    // Auth - dev login
    await page.route(/\/api\/v1\/auth\/dev-login/, async route => {
        const postData = route.request().postDataJSON();
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                token: 'mock-jwt-token',
                user_id: 'mock-user-id',
                role: postData?.role || role,
            }),
        });
    });

    // User profile
    await page.route(/\/api\/v1\/users\/me/, async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                id: 'mock-user-id',
                email: 'test@example.com',
                name: 'Test User',
                role,
                businessId: 'mock-biz-id',
            }),
        });
    });

    // VAPID key
    await page.route(/\/api\/v1\/push\/vapid-public-key/, async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ publicKey: 'BHcc8yi0yQk-PaPakgU-LBINk5Fp2jBiTjn5p4SShxQW12Ao_XXIEKSb80VJVp6AUAZULIzxb3n6uReO_e9Jigo' }),
        });
    });

    // Stats / dashboard
    await page.route(/\/api\/v1\/stats.*/, async route => {
        await route.fulfill({ status: 200, body: JSON.stringify({}) });
    });

    // RFID scan status
    await page.route(/\/api\/v1\/rfid-scan\/status/, async route => {
        await route.fulfill({ status: 200, body: JSON.stringify({ status: 'disconnected' }) });
    });

    // Recent tags
    await page.route(/\/api\/v1\/tags\/live\/recent.*/, async route => {
        await route.fulfill({ status: 200, body: JSON.stringify([]) });
    });

    // Stores
    await page.route(/\/api\/v1\/stores/, async route => {
        await route.fulfill({
            status: 200,
            body: JSON.stringify([
                { id: 's1', name: 'Test Store', address: 'Test Address', stats: { sellers: 0, todaySales: 0, monthlyRevenue: 0 }, isActive: true },
            ]),
        });
    });

    // Suppress WebSocket connection errors
    await page.route(/ws/, async route => {
        await route.abort();
    });

    // Mock window.alert
    await page.addInitScript(() => {
        window.alert = (msg: string) => console.log('Mock Alert:', msg);
    });
}

/**
 * Inject auth state via localStorage (simpler approach, no login click needed).
 */
export async function setupAuth(context: BrowserContext, role: UserRole) {
    await context.addInitScript((r: string) => {
        window.localStorage.setItem('userRole', r);
        window.localStorage.setItem('authToken', 'mock-token');
        window.localStorage.setItem('userId', 'mock-user-id');
    }, role);
}

/**
 * Perform a full dev-login through the UI.
 * Requires `mockAllAPIs` to have been called first.
 */
export async function loginAs(page: Page, role: UserRole) {
    await page.goto('/login');

    const label = ROLE_LABELS[role];
    if (role === 'CUSTOMER') {
        await page.getByText(label).first().click();
        await page.getByRole('button', { name: 'התחבר כלקוח' }).click();
    } else {
        await page.getByText(label).first().click();
        await page.getByRole('button', { name: /התחבר כ/ }).click();
    }

    await page.waitForURL(/.*\/dashboard/);
}

/**
 * Attach console error and page error listeners that fail the test on unexpected errors.
 * Returns a function to retrieve collected errors for manual assertions.
 */
export function expectNoConsoleErrors(page: Page): () => string[] {
    const errors: string[] = [];

    page.on('console', msg => {
        if (msg.type() === 'error') {
            const text = msg.text();
            // Ignore common non-critical errors
            if (
                !text.includes('favicon.ico') &&
                !text.includes('401 (Unauthorized)') &&
                !text.includes('WebSocket') &&
                !text.includes('net::ERR') &&
                !text.includes('WS Error') &&
                !text.includes('isOpen') &&
                !text.includes('non-boolean attribute') &&
                !text.includes('does not recognize the') &&
                !text.includes('status of 500') &&
                !text.includes('Failed to fetch tags') &&
                !text.includes('PushManager') &&
                !text.includes('ServiceWorker') &&
                !text.includes('subscription') &&
                !text.includes('Push notifications')
            ) {
                errors.push(text);
            }
        }
    });

    page.on('pageerror', exception => {
        errors.push(`PageError: ${exception.message}`);
    });

    return () => errors;
}
