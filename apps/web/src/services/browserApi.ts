import { allowedInput, analyseRelationship, composeReading, exploreScenario, findCard, inDeck, isMbtiType, redact, topics, validateBirth, withoutMbti, type DrawnCard, type FeatureId, type Person, type ReadingInput, type RelationshipKind, type ScenarioId } from '@duangjai/core';
import { features } from '../features.ts';
import type { ReadingMode } from '../state/reading.ts';
import { ApiError } from './api.ts';
import type { StoredReading } from './readings.ts';

/** Stands in for the server on static hosting: the same routes, stored in localStorage. */
const PROFILE = 'duangjai-profile';
const READINGS = 'duangjai-readings';

function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { throw new ApiError(413, 'storage-full'); }
}
const need = (feature: FeatureId) => { if (!features[feature]) throw new ApiError(403, 'feature-locked'); };
function compose(input: ReadingInput) {
  if (input.relationship) need('relationship');
  return composeReading(allowedInput(input, features));
}
/** Readings saved while more was open stay stored, but only their open parts are shown. */
function visible(stored: StoredReading): StoredReading {
  if (stored.reading.spread === 'relationship') need('relationship');
  return features.mbti ? stored : { ...stored, reading: withoutMbti(stored.reading) };
}
const readings = () => read<StoredReading[]>(READINGS, []);

/** The link itself carries the cards and nothing about the people. */
const toToken = ({ reading }: StoredReading) => [reading.topic, (reading.spread === 'relationship' ? 'love' : 'five') + (reading.deck === 'majors' ? '-majors' : ''), ...reading.cards.map((c) => c.cardId + (c.orientation === 'reversed' ? 'r' : 'u'))].join('~');
function fromToken(token: string): ReadingInput {
  const [topicId, kind = '', ...parts] = token.split('~');
  const [spread, majors] = kind.split('-');
  const deck = majors ? 'majors' as const : 'full' as const;
  const topic = topics.find((t) => t.id === topicId)?.id;
  const cards = parts.map((p): DrawnCard => ({ cardId: p.slice(0, -1), orientation: p.endsWith('r') ? 'reversed' : 'upright' }));
  const valid = topic && cards.length === 5 && new Set(cards.map((c) => c.cardId)).size === 5 && cards.every((c) => findCard(c.cardId) && inDeck(deck, c.cardId));
  if (!valid) throw new ApiError(404, 'not-found');
  return { topic, cards, deck, ...(spread === 'love' && { relationship: { kind: 'interest' as const, other: {} } }) };
}

interface ProfileBody { displayName: string | null; birthDate: string; birthTime: string | null; mbti: string | null }

export function browserApi(method: string, path: string, body?: unknown): unknown {
  const [, resource, id, action] = path.split('?')[0]!.split('/');
  switch (`${method} ${resource}`) {
    case 'GET profile': return { profile: read<ProfileBody | null>(PROFILE, null) };
    case 'PUT profile': {
      const p = body as ProfileBody;
      if (validateBirth({ date: p.birthDate, time: p.birthTime }) || (p.mbti && !isMbtiType(p.mbti))) throw new ApiError(400, 'invalid-input');
      write(PROFILE, p);
      return { profile: p };
    }
    case 'DELETE profile': localStorage.removeItem(PROFILE); localStorage.removeItem(READINGS); return undefined;
    case 'POST interpretations': return compose(body as ReadingInput);
    case 'POST relationships': { need('relationship'); const { kind, a, b } = body as { kind: RelationshipKind; a: Person; b: Person }; return analyseRelationship(a, b, kind); }
    case 'POST what-if': { need('whatIf'); const { scenario, a, b, card } = body as { scenario: ScenarioId; a: Person; b: Person; card: DrawnCard }; return exploreScenario(scenario, a, b, card); }
    case 'GET shared': return { createdAt: '', reading: redact(compose(fromToken(decodeURIComponent(id ?? '')))) };
  }
  if (resource !== 'readings') throw new ApiError(404, 'not-found');
  if (method === 'GET' && !id) {
    return { items: readings().map(({ reading, ...r }) => ({ ...r, topic: reading.topic, summary: reading.summary, cards: reading.cards.map(({ cardId, orientation }) => ({ cardId, orientation })) })), next: null };
  }
  if (method === 'POST' && !id) {
    const { mode, ...input } = body as ReadingInput & { mode: ReadingMode };
    // Like the server, this keeps the finished reading and not the other person's birth date
    const stored: StoredReading = { id: crypto.randomUUID(), mode, createdAt: new Date().toISOString(), shareToken: null, reading: compose(input) };
    write(READINGS, [stored, ...readings()]);
    return { id: stored.id };
  }
  const found = readings().find((r) => r.id === id);
  if (!found) throw new ApiError(404, 'not-found');
  if (method === 'POST' && action === 'share') return { token: toToken(visible(found)) };
  if (method === 'DELETE' && !action) { write(READINGS, readings().filter((r) => r.id !== id)); return undefined; }
  if (method === 'GET') return visible(found);
  throw new ApiError(404, 'not-found');
}
