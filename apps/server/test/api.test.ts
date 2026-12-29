import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolveFeatures } from '@duangjai/core';
import { buildApp } from '../src/app.ts';
import { openDatabase, type Database } from '../src/db.ts';

let db: Database;
let app: FastifyInstance;
beforeAll(async () => {
  db = await openDatabase({ url: process.env.TEST_DATABASE_URL, directory: 'memory://' });
  app = await buildApp({ db, features: resolveFeatures('all'), requestsPerMinute: 10_000 });
}, 30_000);
afterAll(async () => { await app.close(); await db.close(); });

const cards = ['major-09', 'cups-02', 'swords-09', 'pentacles-04', 'major-17'].map((cardId, i) => ({ cardId, orientation: i % 2 ? 'reversed' : 'upright' }));
const profile = { displayName: 'ฟ้า', birthDate: '1998-04-08', birthTime: '03:20', mbti: 'INFJ' };
const love = { mode: 'love', topic: 'love', cards, person: { mbti: 'INFJ', birth: { date: '1998-04-08' } }, relationship: { kind: 'partner', other: { name: 'เมฆลับ', mbti: 'ESTP', birth: { date: '1991-11-30', time: '21:45' } } } };

function visitor() {
  let cookie = '';
  return async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) => {
    const res = await app.inject({ method, url, ...(payload && { payload }), headers: cookie ? { cookie } : {} });
    const set = res.cookies[0];
    if (set) { cookie = set.value ? `${set.name}=${set.value}` : ''; if (set.value) expect(set).toMatchObject({ httpOnly: true, sameSite: 'Lax' }); }
    return { status: res.statusCode, body: res.body ? res.json() : null };
  };
}

describe('profile', () => {
  it('round-trips dates and times exactly, and edits them', async () => {
    const call = visitor();
    expect((await call('GET', '/api/profile')).body).toEqual({ profile: null });
    await call('PUT', '/api/profile', profile);
    expect((await call('GET', '/api/profile')).body.profile).toEqual(profile);
    await call('PUT', '/api/profile', { ...profile, birthTime: null, mbti: 'ENTP' });
    expect((await call('GET', '/api/profile')).body.profile).toMatchObject({ birthTime: null, mbti: 'ENTP' });
  });
  it.each([[{ birthDate: '2023-02-30' }], [{ birthDate: '2999-01-01' }], [{ birthTime: '25:00' }], [{ mbti: 'XXXX' }], [{ displayName: 'ก'.repeat(41) }]])('rejects %o', async (bad) =>
    expect((await visitor()('PUT', '/api/profile', { ...profile, ...bad })).status).toBe(400));
});

describe('readings', () => {
  it('interprets without storing anything', async () => {
    const [before] = await db.query<{ n: number }>('SELECT count(*)::int n FROM users');
    const res = await visitor()('POST', '/api/interpretations', { topic: 'career', cards });
    expect(res.status).toBe(200);
    expect(res.body.cards).toHaveLength(5);
    expect((await db.query<{ n: number }>('SELECT count(*)::int n FROM users'))[0]).toEqual(before);
  });
  it('rejects duplicates, unknown cards and mismatched modes', async () => {
    const call = visitor();
    expect((await call('POST', '/api/interpretations', { topic: 'love', cards: [cards[0], ...cards.slice(0, 4)] })).status).toBe(400);
    expect((await call('POST', '/api/interpretations', { topic: 'love', cards: [{ ...cards[0], cardId: 'major-99' }, ...cards.slice(1)] })).status).toBe(400);
    expect((await call('POST', '/api/readings', { ...love, mode: 'pick' })).status).toBe(400);
  });
  it('saves, lists, opens and deletes, for the owner only', async () => {
    const [owner, stranger] = [visitor(), visitor()];
    const { status, body } = await owner('POST', '/api/readings', { mode: 'pick', topic: 'love', cards });
    expect(status).toBe(201);
    await stranger('PUT', '/api/profile', profile);
    expect((await owner('GET', '/api/readings')).body.items).toMatchObject([{ id: body.id, mode: 'pick', topic: 'love' }]);
    expect((await owner('GET', `/api/readings/${body.id}`)).body.reading.narrative.length).toBeGreaterThan(2);
    for (const [method, url] of [['GET', ''], ['DELETE', ''], ['POST', '/share'], ['DELETE', '/share']] as const) expect((await stranger(method, `/api/readings/${body.id}${url}`)).status).toBe(404);
    expect((await db.query('SELECT * FROM reading_cards WHERE reading_id = $1', [body.id]))).toHaveLength(5);
    expect((await owner('DELETE', `/api/readings/${body.id}`)).status).toBe(204);
    expect((await db.query('SELECT * FROM reading_cards WHERE reading_id = $1', [body.id]))).toHaveLength(0);
  });
  it('pages through history without gaps', async () => {
    const call = visitor();
    for (let i = 0; i < 23; i++) await call('POST', '/api/readings', { mode: 'auto', topic: 'general', cards });
    const first = (await call('GET', '/api/readings')).body;
    const second = (await call('GET', `/api/readings?before=${first.next}`)).body;
    expect([first.items.length, second.items.length, second.next]).toEqual([20, 3, null]);
    expect(new Set([...first.items, ...second.items].map((r: { id: string }) => r.id)).size).toBe(23);
  });
  it('never stores the other person\'s birth date or time', async () => {
    const call = visitor();
    const { body } = await call('POST', '/api/readings', love);
    const dump = JSON.stringify([await db.query('SELECT * FROM tarot_readings WHERE id = $1', [body.id]), await db.query('SELECT * FROM relationships'), await db.query('SELECT * FROM relationship_readings')]);
    expect(dump).toContain('เมฆลับ');
    expect(dump).not.toMatch(/1991|21:45/);
    await call('POST', '/api/readings', love);
    expect(await db.query(`SELECT * FROM relationships WHERE other_name = 'เมฆลับ'`)).toHaveLength(1);
  });
  it('shares a link without personal details and can revoke it', async () => {
    const call = visitor();
    const { id } = (await call('POST', '/api/readings', love)).body;
    const { token } = (await call('POST', `/api/readings/${id}/share`)).body;
    expect((await call('POST', `/api/readings/${id}/share`)).body.token).toBe(token);
    const shared = await visitor()('GET', `/api/shared/${token}`);
    expect(shared.body.reading.narrative.length).toBeGreaterThan(2);
    expect(JSON.stringify(shared.body)).not.toMatch(/เมฆลับ|ราศี|1998|birthCard|mbti|[IE][NS][FT][JP]/);
    await call('DELETE', `/api/readings/${id}/share`);
    expect((await visitor()('GET', `/api/shared/${token}`)).status).toBe(404);
  });
});

it('checks cards against the chosen deck', async () => {
  const post = async (payload: object) => (await visitor()('POST', '/api/interpretations', { topic: 'general', cards, ...payload })).status;
  expect(await post({ deck: 'full' })).toBe(200);
  expect(await post({ deck: 'majors' })).toBe(400);
  expect(await post({ deck: 'nope' })).toBe(400);
  expect(await post({ deck: 'majors', cards: cards.map((c, i) => ({ ...c, cardId: `unknown-${i}` })) })).toBe(400);
});

it('explores a What If path', async () => {
  const res = await visitor()('POST', '/api/what-if', { scenario: 'open', a: { mbti: 'INFJ' }, b: { mbti: 'ESTP' }, card: cards[0] });
  expect(res.body.reflection.text).toContain('The Hermit');
});

it('deletes every trace of a visitor', async () => {
  const call = visitor();
  await call('PUT', '/api/profile', { ...profile, displayName: 'ลบฉัน' });
  await call('POST', '/api/readings', love);
  const [user] = await db.query<{ id: string }>(`SELECT id FROM users WHERE display_name = 'ลบฉัน'`);
  expect((await call('DELETE', '/api/profile')).status).toBe(204);
  for (const t of ['tarot_readings', 'relationships', 'sessions']) expect(await db.query(`SELECT 1 FROM ${t} WHERE user_id = $1`, [user!.id])).toHaveLength(0);
  expect((await call('GET', '/api/profile')).body.profile).toBeNull();
});

it('hides internal errors', async () => {
  const broken = await buildApp({ db: { ...db, query: async () => { throw new Error('password=secret'); } } });
  const res = await broken.inject({ url: '/api/health' });
  expect(res.statusCode).toBe(500);
  expect(res.body).toBe('{"error":"server-error"}');
  await broken.close();
});

it('the rate limit covers the API but not static files', async () => {
  const limited = await buildApp({ db, requestsPerMinute: 3 });
  limited.get('/cards/back.svg', async () => 'ok');
  const hit = async (url: string) => (await limited.inject(url)).statusCode;
  for (let i = 0; i < 10; i++) expect(await hit('/cards/back.svg')).toBe(200);
  for (let i = 0; i < 3; i++) expect(await hit('/api/health')).toBe(200);
  expect(await hit('/api/health')).toBe(429);
  await limited.close();
});

describe('public release', () => {
  let release: FastifyInstance;
  beforeAll(async () => { release = await buildApp({ db, requestsPerMinute: 10_000 }); });
  afterAll(() => release.close());
  const post = (url: string, payload: object, cookie = '') => release.inject({ method: 'POST', url, payload, headers: { cookie } });

  it('refuses locked features', async () => {
    const { mode: _, ...asReading } = love;
    for (const [url, body] of [
      ['/api/interpretations', asReading], ['/api/readings', love],
      ['/api/relationships/analysis', { kind: 'partner', a: {}, b: {} }], ['/api/what-if', { scenario: 'friends', a: {}, b: {}, card: cards[0] }],
    ] as const) {
      const res = await post(url, body);
      expect([url, res.statusCode, res.json().error]).toEqual([url, 403, 'feature-locked']);
    }
  });
  it('reads the cards without MBTI', async () => {
    const res = await post('/api/interpretations', { topic: 'career', cards, person: { mbti: 'INFJ', birth: { date: '1998-04-08' } } });
    expect(res.statusCode).toBe(200);
    expect(res.json().birth).toBeTruthy();
    expect(res.body).not.toMatch(/INFJ|mbti/i);
  });
  it('keeps readings saved earlier but shows only their open parts', async () => {
    let cookie = '';
    const save = async (payload: object) => { const r = await app.inject({ method: 'POST', url: '/api/readings', payload, headers: { cookie } }); if (r.cookies[0]) cookie = `${r.cookies[0].name}=${r.cookies[0].value}`; return r.json().id as string; };
    const plain = await save({ mode: 'pick', topic: 'career', cards, person: { mbti: 'INFJ' } });
    const pair = await save(love);
    const token = (await app.inject({ method: 'POST', url: `/api/readings/${pair}/share`, headers: { cookie } })).json().token as string;
    const get = (url: string) => release.inject({ method: 'GET', url, headers: { cookie } });
    expect((await get(`/api/readings/${plain}`)).body).not.toContain('INFJ');
    expect((await get(`/api/readings/${pair}`)).statusCode).toBe(403);
    expect((await get(`/api/shared/${token}`)).statusCode).toBe(403);
    expect((await post(`/api/readings/${pair}/share`, {}, cookie)).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: `/api/readings/${pair}`, headers: { cookie } })).statusCode).toBe(200);
    expect((await release.inject({ method: 'DELETE', url: `/api/readings/${pair}`, headers: { cookie } })).statusCode).toBe(204);
  });
});
