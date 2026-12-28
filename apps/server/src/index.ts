import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fastifyStatic from '@fastify/static';
import { buildApp } from './app.ts';
import { openDatabase } from './db.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
if (existsSync(`${root}.env`)) process.loadEnvFile(`${root}.env`);
const production = process.env.NODE_ENV === 'production';

const url = process.env.DATABASE_URL || undefined;
const db = await openDatabase({ url, directory: process.env.PGLITE_DIR || `${root}.data/pglite` });
const app = await buildApp({ db, secureCookies: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : production, logger: production });

const dist = `${root}apps/web/dist`;
if (production && existsSync(dist)) {
  await app.register(fastifyStatic, { root: dist });
  app.setNotFoundHandler((request, reply) => (request.method === 'GET' && !request.url.startsWith('/api/') ? reply.sendFile('index.html') : reply.code(404).send({ error: 'not-found' })));
}

const port = Number(process.env.PORT || 8787);
await app.listen({ port, host: process.env.HOST || '127.0.0.1' });
console.log(`DUANGJAI API on port ${port}, using ${url ? 'PostgreSQL server' : 'embedded PostgreSQL (PGlite)'}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close().then(() => db.close()).finally(() => process.exit(0)));
