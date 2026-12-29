import { composeReading, getAllCards, getAllMbti } from '@duangjai/core';
import { describe, expect, it } from 'vitest';
import { mbtiStory, readingStory } from '../src/story/content.ts';
import { fit, words, wrap } from '../src/story/text.ts';

// Vowels above and below and tone marks take no width, as on screen
const measure = (s: string, size = 10) => s.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length * size * 0.5;
const cards = ['wands-10', 'cups-05', 'major-13', 'pentacles-14', 'major-10'].map((cardId, i) => ({ cardId, orientation: i % 2 ? 'reversed' as const : 'upright' as const }));
const self = { name: 'ใบเฟิร์น', birth: { date: '1998-03-14' }, mbti: 'INFP' as const };
const other = { name: 'ต้นกล้า', birth: { date: '1997-05-02' }, mbti: 'ESTJ' as const };

describe('story text', () => {
  const texts = getAllCards().flatMap((c) => [...Object.values(c.upright), ...Object.values(c.reversed)]);
  it('never starts a line with a mark that belongs to the letter before', () => {
    for (const t of texts) for (const l of wrap(t, 130, measure)) expect(l).not.toMatch(/^[\u0e30-\u0e3a\u0e45-\u0e4eๆ)]/);
  });
  it('loses nothing when it breaks lines', () => {
    const plain = (s: string) => s.replace(/[\s\u00a0]/g, '');
    for (const t of texts) expect(plain(wrap(t, 130, measure).join(''))).toBe(plain(t));
  });
  it('keeps ๆ with its word, and works without a word segmenter', () => {
    expect(words('ค่อย ๆ โต').some((w) => w.includes('ๆ') && w.length > 2)).toBe(true);
    const real = Intl.Segmenter;
    Object.defineProperty(Intl, 'Segmenter', { value: undefined, configurable: true });
    try {
      delete (Intl as { Segmenter?: unknown }).Segmenter;
      for (const t of texts) for (const l of wrap(t, 130, measure)) { expect(l).not.toMatch(/^[\u0e30-\u0e3a\u0e45-\u0e4eๆ]/); expect(measure(l)).toBeLessThanOrEqual(130); }
    } finally { Object.defineProperty(Intl, 'Segmenter', { value: real, configurable: true, writable: true }); }
  });
  it('shrinks long text and ends it with … only when nothing else helps', () => {
    const box = { width: 400, lines: 3, max: 50, min: 30 };
    expect(fit('สั้น', box, measure)).toEqual({ lines: ['สั้น'], size: 50 });
    const long = fit('ความรักที่ค่อย ๆ โตขึ้นทุกวัน '.repeat(12), box, measure);
    expect(long.size).toBe(30);
    expect(long.lines).toHaveLength(3);
    expect(long.lines[2]).toMatch(/…$/);
    for (const l of long.lines) expect(measure(l, 30)).toBeLessThanOrEqual(400);
  });
});

describe('story content', () => {
  const secret = /ใบเฟิร์น|ต้นกล้า|1998|1997|INFP|ESTJ|ราศี/;
  it('carries cards, topic and one line, and nothing about the people', () => {
    const tarot = readingStory(composeReading({ topic: 'career', cards, person: self }));
    expect(tarot).toMatchObject({ kind: 'tarot', title: 'ไพ่เรื่องการงาน' });
    const pair = readingStory(composeReading({ topic: 'love', cards, person: self, relationship: { kind: 'partner', other } }));
    expect(pair.kind).toBe('relationship');
    for (const s of [tarot, pair]) expect(JSON.stringify(s)).not.toMatch(secret);
    if (tarot.kind === 'mbti') throw new Error('wrong kind');
    expect(tarot.cards[1]).toMatchObject({ name: 'Five of Cups', nameTh: '5 ถ้วย', reversed: true });
  });
  it('covers every MBTI type', () => {
    for (const { type } of getAllMbti()) { const s = mbtiStory(type); expect(JSON.stringify(s)).not.toContain('undefined'); expect(s.kind === 'mbti' && s.summary.length).toBeGreaterThan(10); }
  });
});
