import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  drawCards, getAllCards, getCardById, getCardBySlug, getCardMeaning, getCardsBySuit, getMajorArcana, getMinorArcana, hasDuplicates, shuffleDeck,
  type MeaningKey, type Suit,
} from '../src/index.ts';

const keys: MeaningKey[] = ['general', 'love', 'career', 'finance', 'personal_growth'];
const cards = getAllCards();

describe('tarot database', () => {
  it('has exactly 78 cards with unique ids, slugs and names', () => {
    expect(cards).toHaveLength(78);
    for (const key of ['id', 'slug', 'name', 'name_th'] as const) expect(new Set(cards.map((c) => c[key])).size).toBe(78);
  });
  it('splits into 22 major and four suits of 14 in rank order', () => {
    expect(getMajorArcana().map((c) => c.rank)).toEqual(Array.from({ length: 22 }, (_, i) => i));
    expect(getMinorArcana()).toHaveLength(56);
    for (const suit of ['wands', 'cups', 'swords', 'pentacles'] as Suit[]) expect(getCardsBySuit(suit).map((c) => c.rank)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  });
  it.each(cards.map((c) => [c.id, c] as const))('%s is complete', (_, c) => {
    for (const side of [c.upright, c.reversed]) for (const k of keys) expect(side[k]).toMatch(/[\u0E00-\u0E7F]{8,}/);
    expect(c.keywords.length).toBeGreaterThanOrEqual(3);
    expect(c.symbolism.length).toBeGreaterThan(0);
    expect(c.associated_themes.length).toBeGreaterThan(0);
    expect(c.artwork.front).toMatch(/^\/cards\/[a-z]+-\d\d\.svg$/);
    expect(existsSync(new URL(`../../../apps/web/public${c.artwork.front}`, import.meta.url))).toBe(true);
  });
  it('never reuses a meaning', () => {
    const all = cards.flatMap((c) => keys.flatMap((k) => [c.upright[k], c.reversed[k]]));
    expect(all).toHaveLength(780);
    expect(new Set(all).size).toBe(780);
  });
  it('looks cards up by id, slug and topic', () => {
    expect(getCardById('major-09').name).toBe('The Hermit');
    expect(getCardBySlug('three-of-swords')?.id).toBe('swords-03');
    expect(getCardMeaning('major-09', 'upright', 'growth')).toBe(getCardById('major-09').upright.personal_growth);
    expect(() => getCardById('nope')).toThrow();
  });
});

describe('drawing', () => {
  it('shuffles all 78 cards without loss or duplicates', () => {
    const deck = shuffleDeck();
    expect(deck).toHaveLength(78);
    expect(hasDuplicates(deck)).toBe(false);
  });
  it('never repeats a card within a spread', () => {
    for (let i = 0; i < 500; i++) expect(hasDuplicates(drawCards(5))).toBe(false);
  });
  it('is close to uniform for cards and orientation', () => {
    const counts = new Map<string, number>();
    let reversed = 0;
    const rounds = 7800;
    for (let i = 0; i < rounds; i++) {
      const [c] = drawCards(1);
      counts.set(c!.cardId, (counts.get(c!.cardId) ?? 0) + 1);
      if (c!.orientation === 'reversed') reversed++;
    }
    const chi = cards.reduce((sum, c) => sum + ((counts.get(c.id) ?? 0) - 100) ** 2 / 100, 0);
    expect(chi).toBeLessThan(150); // 77 df: p is about 1e-6
    expect(Math.abs(reversed / rounds - 0.5)).toBeLessThan(0.04);
  });
});
