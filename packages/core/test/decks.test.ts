import { describe, expect, it } from 'vitest';
import { composeReading, deckCards, getAllCards, shuffleDeck, type DrawnCard } from '../src/index.ts';

describe('decks', () => {
  it('puts the 22 Major Arcana first in the full deck', () => {
    expect(deckCards('majors')).toHaveLength(22);
    expect(getAllCards().slice(0, 22)).toEqual(deckCards('majors'));
  });
  it('shuffles only the chosen deck', () => {
    const cards = shuffleDeck(undefined, 'majors');
    expect(new Set(cards.map((c) => c.cardId))).toEqual(new Set(deckCards('majors').map((c) => c.id)));
  });
  it('explains a Major Arcana deck instead of counting majors', () => {
    const cards = deckCards('majors').slice(0, 5).map((c): DrawnCard => ({ cardId: c.id, orientation: 'upright' }));
    const majors = composeReading({ topic: 'general', cards, deck: 'majors' });
    expect(majors.deck).toBe('majors');
    expect(majors.narrative[0]).toContain('ไพ่ชุดใหญ่ล้วน');
    expect(composeReading({ topic: 'general', cards }).narrative[0]).toContain('ไพ่ชุดใหญ่ถึง 5 ใบ');
  });
  it('rejects a card from outside the deck', () => {
    const cards = ['major-01', 'major-02', 'major-03', 'major-04', 'cups-01'].map((cardId): DrawnCard => ({ cardId, orientation: 'upright' }));
    expect(() => composeReading({ topic: 'general', cards, deck: 'majors' })).toThrow();
  });
});
