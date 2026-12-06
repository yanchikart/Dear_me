import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/smoke',
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.SMOKE_BASE_URL || 'https://yanchikart.github.io/Dear_me/',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
