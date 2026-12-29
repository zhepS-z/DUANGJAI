import type { DeckId, DrawnCard, Features, Topic } from '@duangjai/core';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { features } from '../features.ts';

export type ReadingMode = 'pick' | 'auto' | 'love';
export const relationshipTypes = [
  ['crush', 'คนที่ชอบ'], ['interest', 'คนที่กำลังคุยกัน'], ['partner', 'คนรักปัจจุบัน'], ['ex', 'คนรักเก่า'],
] as const;
export type RelationshipType = (typeof relationshipTypes)[number][0];
export interface PersonDraft { name: string; birthDate: string; birthTime: string; mbti: string }
export const emptyPerson: PersonDraft = { name: '', birthDate: '', birthTime: '', mbti: '' };

/** What the visitor chooses before the table. Null means "not answered yet". */
export interface Choices {
  mode: ReadingMode | null;
  topic: Topic | null;
  relationshipType: RelationshipType | null;
  deck: DeckId | null;
}
export interface Session extends Choices {
  cards: DrawnCard[];
  /** Set once the current cards are saved, so a refresh cannot save them twice. */
  savedId: string | null;
  /** The visitor as typed for a relationship reading. Null uses the profile. */
  self: PersonDraft | null;
  other: PersonDraft;
}
export const emptySession: Session = { mode: null, topic: null, relationshipType: null, deck: null, cards: [], savedId: null, self: null, other: emptyPerson };

export type Step = 'mode' | 'topic' | 'setup';
/** Step 2 asks about a topic, or about the other person in a relationship reading. */
export const hasFocus = (s: Choices) => (s.mode === 'love' ? s.relationshipType !== null : s.topic !== null);
export const isReady = (s: Choices) => s.mode !== null && hasFocus(s) && s.deck !== null;
/** The furthest step the answers allow, so no address can skip a question. */
export function reachableStep(wanted: string | null, s: Choices): Step {
  if (!s.mode || (wanted !== 'topic' && wanted !== 'setup')) return 'mode';
  return wanted === 'setup' && hasFocus(s) ? 'setup' : 'topic';
}
/**
 * Applies answers. Cards already drawn belong to the old answers, so a real change clears them.
 * Every other answer stays: it is still valid, or waits unused until its mode is chosen again.
 */
export function applyChoices(s: Session, patch: Partial<Choices>): Partial<Session> {
  const changed = (Object.keys(patch) as (keyof Choices)[]).some((k) => patch[k] !== s[k]);
  return changed ? { ...patch, cards: [], savedId: null } : patch;
}

/** Drops a stored answer whose feature is locked, so an old tab cannot reopen it. */
export const openAnswers = (s: Session, open: Features): Session => (s.mode === 'love' && !open.relationship ? { ...s, ...applyChoices(s, { mode: null }) } : s);

interface ReadingState extends Session {
  choose(patch: Partial<Choices>): void;
  set(values: Partial<Session>): void;
  reset(): void;
}

/** The reading in progress. Session storage survives a refresh and is gone when the tab closes. */
export const useReading = create<ReadingState>()(
  persist((set) => ({ ...emptySession, set, choose: (patch) => set((s) => applyChoices(s, patch)), reset: () => set(emptySession) }), {
    name: 'duangjai-reading',
    storage: createJSONStorage(() => sessionStorage),
    merge: (stored, now) => ({ ...now, ...openAnswers({ ...now, ...(stored as Partial<Session>) }, features) }),
    partialize: ({ set: _, choose: _c, reset: _r, ...rest }) => rest,
  }),
);
