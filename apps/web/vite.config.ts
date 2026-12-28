import { copyFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** GitHub Pages has no rewrites. It serves 404.html for unknown paths, so deep links start the app from there. */
const pagesFallback: Plugin = {
  name: 'pages-fallback',
  apply: 'build',
  writeBundle({ dir }) { copyFileSync(`${dir}/index.html`, `${dir}/404.html`); },
};

export default defineConfig(({ mode }) => ({
  // `--mode pages` builds the browser-only site served from /DUANGJAI/
  ...(mode === 'pages' && { base: '/DUANGJAI/', build: { outDir: 'dist-pages' } }),
  plugins: [react(), ...(mode === 'pages' ? [pagesFallback] : [])],
  server: { port: 5173, proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT || 8787}` } },
}));
