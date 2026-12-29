import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import { allowedInput, analyseRelationship, composeReading, enhanceReading, exploreScenario, releaseFeatures, withoutMbti, type FeatureId, type Features, type InterpretationProvider, type Reading, type ReadingInput } from '@duangjai/core';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import type { Database } from './db.ts';
import { readingStore } from './readings.ts';
import { idParam, pageQuery, profileBody, readingBody, relationshipBody, saveBody, tokenParam, whatIfBody } from './schemas.ts';
import { sessions } from './session.ts';

export interface AppOptions { db: Database; features?: Features; secureCookies?: boolean; provider?: InterpretationProvider | null; logger?: boolean; trustProxy?: boolean; requestsPerMinute?: number }

/** A feature this release does not offer. */
class Locked extends Error { statusCode = 403; }

/** Zod leaves optional keys as undefined; the engine treats them as absent either way. */
const asInput = (value: unknown) => value as ReadingInput;

export async function buildApp({ db, features = releaseFeatures, secureCookies = false, provider = null, logger = false, trustProxy = false, requestsPerMinute = 120 }: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger, trustProxy, bodyLimit: 32 * 1024 });
  await app.register(cookie);
  await app.register(rateLimit, {
    max: requestsPerMinute, timeWindow: '1 minute',
    // One visit to the deck loads 78 images, which must not use up the API allowance
    allowList: (request) => !request.url.startsWith('/api/'),
  });
  app.addHook('onSend', async (_request, reply) => {
    reply.headers({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin' });
  });
  const session = sessions(db, secureCookies);
  const readings = readingStore(db);

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'invalid-input', fields: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
    if (error instanceof Locked) return reply.code(403).send({ error: 'feature-locked' });
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply.code(status).send({ error: status === 429 ? 'too-many-requests' : status >= 500 ? 'server-error' : 'bad-request' });
  });
  const missing = { error: 'not-found' };
  const need = (feature: FeatureId) => { if (!features[feature]) throw new Locked(); };
  /** Turns a request into engine input, refusing or dropping what is locked. */
  const allowed = (value: unknown) => {
    const input = asInput(value);
    if (input.relationship) need('relationship');
    return allowedInput(input, features);
  };
  /** Readings saved while more was open stay stored, but only their open parts are shown. */
  const visible = <T extends { reading: Reading }>(stored: T): T => {
    if (stored.reading.spread === 'relationship') need('relationship');
    return features.mbti ? stored : { ...stored, reading: withoutMbti(stored.reading) };
  };

  app.get('/api/health', async () => { await db.query('SELECT 1'); return { ok: true }; });

  app.get('/api/profile', async (request) => {
    const userId = await session.find(request);
    if (!userId) return { profile: null };
    const [u] = await db.query<{ display_name: string | null; birth_date: string | null; birth_time: string | null; mbti_type: string | null }>(
      `SELECT display_name, birth_date::text AS birth_date, to_char(birth_time, 'HH24:MI') AS birth_time, mbti_type FROM users WHERE id = $1`, [userId]);
    return { profile: u?.birth_date ? { displayName: u.display_name, birthDate: u.birth_date, birthTime: u.birth_time, mbti: u.mbti_type } : null };
  });
  app.put('/api/profile', async (request, reply) => {
    const p = profileBody.parse(request.body);
    const userId = await session.ensure(request, reply);
    await db.query('UPDATE users SET display_name = $2, birth_date = $3, birth_time = $4, mbti_type = $5, updated_at = now() WHERE id = $1', [userId, p.displayName || null, p.birthDate, p.birthTime || null, p.mbti]);
    return { profile: p };
  });
  /** Removes the visitor and everything linked to them. */
  app.delete('/api/profile', async (request, reply) => {
    const userId = await session.find(request);
    if (userId) await db.query('DELETE FROM users WHERE id = $1', [userId]);
    session.clear(reply);
    return reply.code(204).send();
  });

  app.post('/api/interpretations', async (request) => enhanceReading(composeReading(allowed(readingBody.parse(request.body))), provider));
  app.post('/api/relationships/analysis', async (request) => {
    need('relationship');
    const { kind, a, b } = relationshipBody.parse(request.body);
    return analyseRelationship(asInput({ person: a }).person!, asInput({ person: b }).person!, kind);
  });
  app.post('/api/what-if', async (request) => {
    need('whatIf');
    const { scenario, a, b, card } = whatIfBody.parse(request.body);
    return exploreScenario(scenario, asInput({ person: a }).person!, asInput({ person: b }).person!, card);
  });

  /** The reading is rebuilt here, so a client cannot store arbitrary text. */
  app.post('/api/readings', async (request, reply) => {
    const { mode, ...body } = saveBody.parse(request.body);
    const input = allowed(body);
    const reading = await enhanceReading(composeReading(input), provider);
    const userId = await session.ensure(request, reply);
    return reply.code(201).send({ id: await readings.save(userId, mode, input, reading) });
  });
  app.get('/api/readings', async (request) => {
    const { before } = pageQuery.parse(request.query);
    const userId = await session.find(request);
    return userId ? readings.list(userId, before) : { items: [], next: null };
  });
  app.get('/api/readings/:id', async (request, reply) => {
    const { id } = idParam.parse(request.params);
    const userId = await session.find(request);
    const stored = userId && (await readings.get(userId, id));
    return stored ? visible(stored) : reply.code(404).send(missing);
  });
  app.delete('/api/readings/:id', async (request, reply) => {
    const { id } = idParam.parse(request.params);
    const userId = await session.find(request);
    return userId && (await readings.remove(userId, id)) ? reply.code(204).send() : reply.code(404).send(missing);
  });
  app.post('/api/readings/:id/share', async (request, reply) => {
    const { id } = idParam.parse(request.params);
    const userId = await session.find(request);
    const stored = userId && (await readings.get(userId, id));
    if (stored) visible(stored);
    const token = stored && (await readings.share(userId, id));
    return token ? { token } : reply.code(404).send(missing);
  });
  app.delete('/api/readings/:id/share', async (request, reply) => {
    const { id } = idParam.parse(request.params);
    const userId = await session.find(request);
    return userId && (await readings.unshare(userId, id)) ? reply.code(204).send() : reply.code(404).send(missing);
  });
  app.get('/api/shared/:token', async (request, reply) => {
    const { token } = tokenParam.parse(request.params);
    const shared = await readings.shared(token);
    return shared ? visible(shared) : reply.code(404).send(missing);
  });
  return app;
}
