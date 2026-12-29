import { copyFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** GitHub Pages has no rewrites. It serves 404.html for unknown paths, so deep links start the app from there. */
const pagesFallback: Plugin = {
  name: 'pages-fallback',
  apply: 'build',
  writeBundle({ dir }) { copyFileSync(`${dir}/index.html`, `${dir}/404.html`); },
};

/** Google AdSense, on the public site only, so development and tests never request an ad. The id is public by design. */
const adsense: Plugin = {
  name: 'adsense',
  transformIndexHtml: () => [{
    tag: 'script', injectTo: 'head',
    attrs: { async: true, src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6929307269767971', crossorigin: 'anonymous' },
  }],
};

/** The repository's .env, shared with the server. Only names starting with DUANGJAI_ are read here. */
const env = (mode: string) => loadEnv(mode, fileURLToPath(new URL('../../', import.meta.url)), 'DUANGJAI_');

export default defineConfig(({ mode }) => ({
  // `--mode pages` and `--mode vercel` build the browser-only site. Pages serves it from /DUANGJAI/
  ...(mode === 'pages' && { base: '/DUANGJAI/', build: { outDir: 'dist-pages' } }),
  ...(mode === 'vercel' && { build: { outDir: 'dist-vercel' } }),
  define: { 'import.meta.env.VITE_FEATURES': JSON.stringify(env(mode).DUANGJAI_FEATURES ?? '') },
  plugins: [react(), ...(mode === 'pages' ? [pagesFallback] : []), ...(mode === 'vercel' ? [adsense] : [])],
  // Two dev servers at once must not share one dependency cache
  ...(process.env.WEB_PORT && { cacheDir: `../../node_modules/.vite-${process.env.WEB_PORT}` }),
  server: { port: Number(process.env.WEB_PORT || 5173), strictPort: true, proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT || 8787}` } },
}));
