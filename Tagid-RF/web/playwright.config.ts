/* eslint-disable no-undef */
import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration for Shifty Web App E2E Tests
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
    testDir: './e2e',

    /* Output directory for test artifacts (screenshots, traces) */
    outputDir: './test-results',

    /* Maximum time one test can run */
    timeout: 30 * 1000,

    /* Fail the build on CI if you accidentally left test.only in the source code */
    forbidOnly: !!process.env.CI,

    /* Retry on CI only */
    retries: process.env.CI ? 2 : 0,

    /* Opt out of parallel tests on CI */
    workers: process.env.CI ? 1 : undefined,

    /* Reporter to use */
    reporter: [
        ['html', { open: 'never' }],
        ['list'],
    ],

    /* Shared settings for all projects */
    use: {
        /* Base URL for actions like `await page.goto('/')` */
        baseURL: 'http://localhost:5001',

        /* Collect trace when retrying the failed test */
        trace: 'on-first-retry',

        /* Screenshot on failure */
        screenshot: 'only-on-failure',
    },

    /* Configure projects for major browsers */
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
        /* Mobile viewport — always enabled */
        {
            name: 'mobile-chrome',
            use: { ...devices['Pixel 7'] },
        },
        /* Firefox — enable via ALL_BROWSERS=1 env var */
        ...(process.env.ALL_BROWSERS
            ? [
                {
                    name: 'firefox',
                    use: { ...devices['Desktop Firefox'] },
                },
                {
                    name: 'mobile-safari',
                    use: { ...devices['iPhone 14'] },
                },
            ]
            : []),
    ],

    /* Run your local dev server before starting the tests */
    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:5001',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
    },
});
