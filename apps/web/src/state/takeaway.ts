import type { Reading } from '@duangjai/core';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** What someone ticked and wrote under one reading. Items are kept by their position in the list. */
export interface TakeawayEntry { done: number[]; notes: Record<number, string> }
interface Takeaway {
  entries: Record<string, TakeawayEntry>;
  toggle(key: string, item: number): void;
  note(key: string, question: number, text: string): void;
  forget(key: string): void;
  reset(): void;
}
export const emptyEntry: TakeawayEntry = { done: [], notes: {} };
const LIMIT = 50;

/** The same cards on the same topic are the same reading, whether or not it has been saved yet. */
export const takeawayKey = (r: Pick<Reading, 'spread' | 'topic' | 'cards'>) => [r.spread, r.topic, ...r.cards.map((c) => c.cardId + (c.orientation === 'reversed' ? 'r' : 'u'))].join('~');

/** Moves the entry to the end, so the oldest untouched ones are dropped first. An entry with nothing in it is not kept. */
function put(entries: Takeaway['entries'], key: string, entry: TakeawayEntry): Takeaway['entries'] {
  const { [key]: _, ...others } = entries;
  const used = entry.done.length > 0 || Object.keys(entry.notes).length > 0;
  return Object.fromEntries([...Object.entries(others), ...(used ? [[key, entry] as const] : [])].slice(-LIMIT));
}

/** Private notes. They stay in this browser and are never sent anywhere or added to a shared link. */
export const useTakeaway = create<Takeaway>()(
  persist((set) => ({
    entries: {},
    toggle: (key, item) => set(({ entries }) => {
      const entry = entries[key] ?? emptyEntry;
      return { entries: put(entries, key, { ...entry, done: entry.done.includes(item) ? entry.done.filter((i) => i !== item) : [...entry.done, item] }) };
    }),
    note: (key, question, text) => set(({ entries }) => {
      const entry = entries[key] ?? emptyEntry;
      const { [question]: _, ...others } = entry.notes;
      return { entries: put(entries, key, { ...entry, notes: text ? { ...others, [question]: text } : others }) };
    }),
    forget: (key) => set(({ entries }) => ({ entries: put(entries, key, emptyEntry) })),
    reset: () => set({ entries: {} }),
  }), { name: 'duangjai-takeaway', partialize: ({ entries }) => ({ entries }) }),
);
