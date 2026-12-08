import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4174';

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    workers: process.env.CI ? 2 : undefined,
    use: { baseURL, trace: 'retain-on-failure' },
    projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
        name: browserName,
        use: { browserName },
    })),
    webServer: {
        command: 'node scripts/serve-demo.js',
        env: { DOM_EFFECTS_PORT: '4174' },
        url: baseURL + '/docs/',
    },
});
