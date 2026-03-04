import { test, expect } from '@playwright/test';

test.describe('Backend Health Check', () => {
    test('Local backend should be running and responsive', async () => {
        // The backend runs locally on port 8000 (not via docker)
        const response = await fetch('http://127.0.0.1:8000/health');

        // Assert that the server responded with a 200 OK
        expect(response.ok).toBeTruthy();
        expect(response.status).toBe(200);

        // Check the JSON response content
        const data = await response.json();
        expect(data).toHaveProperty('status', 'healthy');
    });
});
