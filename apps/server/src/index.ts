import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fastifyStatic from '@fastify/static';
import { resolveFeatures } from '@duangjai/core';
import { buildApp } from './app.ts';
import { openDatabase } from './db.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
if (existsSync(`${root}.env`)) process.loadEnvFile(`${root}.env`);
const production = process.env.NODE_ENV === 'production';

const url = process.env.DATABASE_URL || undefined;
const db = await openDatabase({ url, directory: process.env.PGLITE_DIR || `${root}.data/pglite` });
const app = await buildApp({ db, features: resolveFeatures(process.env.DUANGJAI_FEATURES), secureCookies: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : production, logger: production, trustProxy: process.env.TRUST_PROXY === 'true', requestsPerMinute: Number(process.env.RATE_LIMIT || (production ? 120 : 2000)) });

const dist = `${root}apps/web/dist`;
if (production && existsSync(dist)) {
  await app.register(fastifyStatic, { root: dist });
  app.setNotFoundHandler((request, reply) => (request.method === 'GET' && !request.url.startsWith('/api/') ? reply.sendFile('index.html') : reply.code(404).send({ error: 'not-found' })));
}

// Hosts set PORT in production. In development it often belongs to the web server, so only API_PORT counts
const port = Number(process.env.API_PORT || (production && process.env.PORT) || 8787);
await app.listen({ port, host: process.env.HOST || '127.0.0.1' });
console.log(`DUANGJAI API on port ${port}, using ${url ? 'PostgreSQL server' : 'embedded PostgreSQL (PGlite)'}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close().then(() => db.close()).finally(() => process.exit(0)));
