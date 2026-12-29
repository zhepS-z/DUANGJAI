import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

/** Tests the published builds. SITE_URL tests a site that is already online instead. */
const online = process.env.SITE_URL ?? process.env.PAGES_URL;
const pages = 'http://localhost:4173/DUANGJAI/';
const vercel = 'http://localhost:4174/';
export default defineConfig({
  ...base,
  testDir: 'e2e-pages',
  projects: online ? [{ name: 'online', use: { baseURL: online } }] : [{ name: 'pages', use: { baseURL: pages } }, { name: 'vercel', use: { baseURL: vercel } }],
  webServer: online ? undefined : [
    { command: 'npm run preview -w @duangjai/web -- --mode pages --port 4173 --strictPort', url: pages, reuseExistingServer: false },
    { command: 'node e2e-pages/vercelServer.ts', url: vercel, reuseExistingServer: false },
  ],
});
