import type { DrawnCard, Topic } from '@duangjai/core';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ReadingMode = 'pick' | 'auto' | 'love';
export const relationshipTypes = [
  ['crush', 'คนที่ชอบ'], ['interest', 'คนที่กำลังคุยกัน'], ['partner', 'คนรักปัจจุบัน'], ['ex', 'คนรักเก่า'],
] as const;
export type RelationshipType = (typeof relationshipTypes)[number][0];
export interface PersonDraft { name: string; birthDate: string; birthTime: string; mbti: string }
export const emptyPerson: PersonDraft = { name: '', birthDate: '', birthTime: '', mbti: '' };

interface ReadingState {
  mode: ReadingMode;
  topic: Topic;
  cards: DrawnCard[];
  other: PersonDraft;
  relationshipType: RelationshipType;
  /** Set once the current cards are saved, so a refresh cannot save them twice. */
  savedId: string | null;
  set(values: Partial<Omit<ReadingState, 'set'>>): void;
}

/** The reading in progress. Session storage survives a refresh and is gone when the tab closes. */
export const useReading = create<ReadingState>()(
  persist((set) => ({ mode: 'pick', topic: 'general', cards: [], other: emptyPerson, relationshipType: 'crush', savedId: null, set }), {
    name: 'duangjai-reading',
    storage: createJSONStorage(() => sessionStorage),
    partialize: ({ set: _, ...rest }) => rest,
  }),
);
