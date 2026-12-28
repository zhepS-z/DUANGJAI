import { defineConfig } from '@playwright/test';

/** Uses the installed Edge or Chrome, so no browser download is needed. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 5,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome'),
    actionTimeout: 10_000,
    viewport: { width: 1360, height: 820 },
    launchOptions: { args: ['--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 60_000 },
});
