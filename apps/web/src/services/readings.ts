import { allowedInput, analyseRelationship, composeReading, exploreScenario, isMbtiType, type DrawnCard, type Person, type Reading, type ReadingInput, type RelationshipAnalysis, type RelationshipKind, type ScenarioId, type Topic, type WhatIfResult } from '@duangjai/core';
import { features } from '../features.ts';
import type { PersonDraft, ReadingMode } from '../state/reading.ts';
import { api, ApiError } from './api.ts';
import { asset } from './hosting.ts';

export interface StoredReading { id: string; mode: ReadingMode; createdAt: string; shareToken: string | null; reading: Reading }
export interface HistoryItem { id: string; mode: ReadingMode; createdAt: string; shareToken: string | null; topic: Topic; summary: string; cards: DrawnCard[] }

export function toPerson(d: PersonDraft, use = { mbti: true, birth: true }): Person {
  return {
    ...(d.name.trim() && { name: d.name.trim() }),
    ...(use.birth && d.birthDate && { birth: { date: d.birthDate, ...(d.birthTime && { time: d.birthTime }) } }),
    ...(use.mbti && isMbtiType(d.mbti) && { mbti: d.mbti }),
  };
}

/** The API is authoritative. When it cannot be reached or is rate limiting, the same engine runs here so a drawn spread is never wasted. */
async function withLocal<T>(remote: Promise<T>, local: () => T): Promise<{ value: T; offline: boolean }> {
  try {
    return { value: await remote, offline: false };
  } catch (error) {
    if (error instanceof ApiError && (error.offline || error.status === 429)) return { value: local(), offline: error.offline };
    throw error;
  }
}

export const interpret = (wanted: ReadingInput) => {
  const input = allowedInput(wanted, features);
  return withLocal<Reading>(api('POST', '/interpretations', input), () => composeReading(input));
};
export const analyse = (kind: RelationshipKind, a: Person, b: Person) => withLocal<RelationshipAnalysis>(api('POST', '/relationships/analysis', { kind, a, b }), () => analyseRelationship(a, b, kind));
export const whatIf = (scenario: ScenarioId, a: Person, b: Person, card: DrawnCard) => withLocal<WhatIfResult>(api('POST', '/what-if', { scenario, a, b, card }), () => exploreScenario(scenario, a, b, card));

export const saveReading = async (mode: ReadingMode, input: ReadingInput) => (await api<{ id: string }>('POST', '/readings', { mode, ...allowedInput(input, features) })).id;
export const listReadings = (before?: string) => api<{ items: HistoryItem[]; next: string | null }>('GET', `/readings${before ? `?before=${before}` : ''}`);
export const getReading = (id: string) => api<StoredReading>('GET', `/readings/${encodeURIComponent(id)}`);
export const deleteReading = (id: string) => api<void>('DELETE', `/readings/${id}`);
export const stopSharing = (id: string) => api<void>('DELETE', `/readings/${id}/share`);
export const getShared = (token: string) => api<{ createdAt: string; reading: Reading }>('GET', `/shared/${encodeURIComponent(token)}`);

/** The public link. It shows the cards and what they say, and nothing about the people. */
export async function readingLink(id: string): Promise<string> {
  const { token } = await api<{ token: string }>('POST', `/readings/${id}/share`);
  return `${location.origin}${asset(`share/${token}`)}`;
}

/** Opens the share sheet where there is one, otherwise copies the link. */
export async function shareReading(id: string): Promise<'shared' | 'copied' | 'cancelled'> {
  const url = await readingLink(id);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: 'คำอ่านไพ่จาก DUANGJAI', url }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  await navigator.clipboard.writeText(url);
  return 'copied';
}
