import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

/** Tests the GitHub Pages build. Set PAGES_URL to test a published site instead of the local build. */
const url = process.env.PAGES_URL ?? 'http://localhost:4173/DUANGJAI/';
export default defineConfig({
  ...base,
  testDir: 'e2e-pages',
  use: { ...base.use, baseURL: url },
  webServer: process.env.PAGES_URL ? undefined : { command: 'npm run preview -w @duangjai/web -- --mode pages --port 4173 --strictPort', url, reuseExistingServer: false },
});
