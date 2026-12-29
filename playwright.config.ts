import { defineConfig } from '@playwright/test';

const site = (web: number, api: number, features: string) => ({
  command: 'npm run dev', url: `http://localhost:${web}/api/health`, reuseExistingServer: true, timeout: 60_000,
  // PGlite allows one process per folder, so each server gets its own
  env: { WEB_PORT: String(web), API_PORT: String(api), DUANGJAI_FEATURES: features, PGLITE_DIR: `.data/test-${web}` },
});

/** Uses the installed Edge or Chrome, so no browser download is needed. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 5,
  fullyParallel: true,
  use: {
    channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome'),
    actionTimeout: 10_000,
    viewport: { width: 1360, height: 820 },
    launchOptions: { args: ['--ignore-gpu-blocklist'] },
  },
  projects: [
    // What visitors get, and everything else with the locked features opened
    { name: 'release', testMatch: ['release.spec.ts', 'table.spec.ts'], use: { baseURL: 'http://localhost:5174' } },
    { name: 'full', testIgnore: ['release.spec.ts', 'table.spec.ts'], use: { baseURL: 'http://localhost:5175' } },
  ],
  webServer: [site(5174, 8788, ''), site(5175, 8789, 'all')],
});
