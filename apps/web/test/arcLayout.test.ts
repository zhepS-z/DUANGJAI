import { describe, expect, it } from 'vitest';
import { CARD, computeArc, layoutFor, rowCounts, tallLayout, wideLayout } from '../src/three/arcLayout.ts';

describe.each([['wide', wideLayout], ['tall', tallLayout]] as const)('%s arc', (_, { arc, slots }) => {
  const cards = computeArc(78, arc);
  it('places all 78 cards', () => {
    expect(cards).toHaveLength(78);
    expect(rowCounts(78, arc).reduce((a, b) => a + b)).toBe(78);
    expect(new Set(cards.map((c) => `${c.x.toFixed(3)},${c.y.toFixed(3)},${c.z.toFixed(3)}`)).size).toBe(78);
  });
  it('faces every card toward the centre', () => {
    for (const c of cards) {
      const r = Math.hypot(c.x, c.z);
      expect(Math.sin(c.yaw)).toBeCloseTo(-c.x / r);
      expect(Math.cos(c.yaw)).toBeCloseTo(-c.z / r);
    }
  });
  it('keeps at least 85% of each card uncovered by its neighbour', () => {
    for (let i = 1; i < cards.length; i++) {
      const [a, b] = [cards[i - 1]!, cards[i]!];
      if (a.row === b.row) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(CARD.width * arc.scale * 0.85);
    }
  });
  it('has five reading positions in front of the arc', () => {
    expect(slots).toHaveLength(5);
    for (const s of slots) expect(s.z).toBeGreaterThan(1);
  });
  it('is configurable without touching the maths', () => expect(new Set(computeArc(78, { ...arc, rows: 2, radius: 9 }).map((c) => c.row)).size).toBe(2));
});

describe.each([['wide', 1.6], ['tall', 0.5]] as const)('22-card %s arc', (_, aspect) => {
  const { arc } = layoutFor(aspect, 22);
  const cards = computeArc(22, arc);
  it('keeps every card clear of its neighbours', () => {
    expect(cards).toHaveLength(22);
    for (let i = 1; i < 22; i++) if (cards[i]!.row === cards[i - 1]!.row) expect(Math.hypot(cards[i]!.x - cards[i - 1]!.x, cards[i]!.z - cards[i - 1]!.z)).toBeGreaterThan(CARD.width * arc.scale * 0.85);
  });
  it('is the same object each time, so resizing does not rebuild the scene', () => expect(layoutFor(aspect, 22)).toBe(layoutFor(aspect, 22)));
});
