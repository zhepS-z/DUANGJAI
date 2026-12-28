import { describe, expect, it } from 'vitest';
import {
  analyseRelationship, birthContext, compareMbti, composeReading, drawCards, enhanceReading, exploreScenario, getAllCards, getAllMbti, getCardById, mbtiTypes, scenarioIds, topics, validateBirth,
  type DrawnCard, type Reading,
} from '../src/index.ts';

const hermitFirst: DrawnCard[] = [
  { cardId: 'major-09', orientation: 'upright' }, { cardId: 'cups-02', orientation: 'upright' }, { cardId: 'swords-09', orientation: 'reversed' },
  { cardId: 'pentacles-04', orientation: 'upright' }, { cardId: 'major-17', orientation: 'upright' },
];
const birth = { date: '1998-04-08', time: '03:20' };
const text = (r: Reading) => JSON.stringify(r);
const now = new Date(2026, 11, 29);

describe('birth context', () => {
  it('validates dates and times', () => {
    expect(validateBirth({ date: '2000-02-29' }, now)).toBeNull();
    expect(validateBirth({ date: '2001-02-29' }, now)).toBe('invalid-date');
    expect(validateBirth({ date: '08/04/1998' }, now)).toBe('invalid-date');
    expect(validateBirth({ date: '2027-01-01' }, now)).toBe('future-date');
    expect(validateBirth({ date: '1850-01-01' }, now)).toBe('too-old');
    expect(validateBirth({ date: '2000-01-01', time: '24:00' }, now)).toBe('invalid-time');
    expect(validateBirth({ date: '2000-01-01', time: '' }, now)).toBeNull();
  });
  it.each([['2000-03-20', 'มีน'], ['2000-03-21', 'เมษ'], ['2000-12-21', 'ธนู'], ['2000-12-22', 'มังกร'], ['2000-01-19', 'มังกร'], ['2000-01-20', 'กุมภ์']])('%s is %s', (date, sign) => expect(birthContext({ date }, now).sign.name).toBe(sign));
  it('uses the birth time only when it is given', () => {
    // 1998-04-08 was a Wednesday
    expect(birthContext({ date: '1998-04-08' }, now)).toMatchObject({ time: null, weekday: { name: 'พุธ', adjusted: false } });
    expect(birthContext({ date: '1998-04-08', time: '19:00' }, now).weekday.name).toBe('พุธกลางคืน');
    expect(birthContext({ date: '1998-04-08', time: '03:20' }, now).weekday).toMatchObject({ name: 'อังคาร', adjusted: true });
    expect(birthContext({ date: '1998-04-09', time: '02:00' }, now).weekday.name).toBe('พุธกลางคืน');
  });
  it('counts age by birthday', () => {
    expect(birthContext({ date: '2000-12-29' }, now).age).toBe(26);
    expect(birthContext({ date: '2000-12-30' }, now).age).toBe(25);
  });
});

describe('mbti', () => {
  it('has 16 complete profiles that point at real cards', () => {
    expect(getAllMbti()).toHaveLength(16);
    for (const p of getAllMbti()) {
      expect(() => getCardById(p.card.id)).not.toThrow();
      for (const f of ['tendencies', 'communication', 'emotional', 'relationship', 'career', 'stress', 'growth'] as const) expect(p[f].length).toBeGreaterThan(15);
    }
  });
  it('compares every pair and names the right person on each side', () => {
    for (const a of mbtiTypes) for (const b of mbtiTypes) expect(JSON.stringify(compareMbti(a, b))).not.toMatch(/\{[ab]\}/);
    expect(compareMbti('INFJ', 'ENFP', 'คุณ', 'เมฆ')[0]!.summary).toBe('เมฆได้พลังจากการอยู่กับคน ส่วนคุณได้พลังจากเวลาเงียบ');
  });
});

describe('reading composer', () => {
  it('keeps the database meaning and adds MBTI beside it', () => {
    const r = composeReading({ topic: 'career', cards: hermitFirst, person: { mbti: 'INFJ', birth } });
    expect(r.cards[0]!.traditionalMeaning).toBe(getCardById('major-09').upright.career);
    expect(r.cards[0]!.interpretation).toContain(getCardById('major-09').upright.career);
    expect(r.cards[0]!.mbtiPerspective).toContain('INFJ');
    expect(r.cards[0]!.mbtiPerspective).toContain('ความเงียบเป็นที่ชาร์จพลัง');
  });
  it('changes the perspective, not the tarot meaning, between types', () => {
    const [a, b] = (['INFJ', 'ENFP'] as const).map((mbti) => composeReading({ topic: 'general', cards: hermitFirst, person: { mbti } }));
    a!.cards.forEach((c, i) => {
      expect(c.interpretation).toBe(b!.cards[i]!.interpretation);
      expect(c.mbtiPerspective!.replace('INFJ', '')).not.toBe(b!.cards[i]!.mbtiPerspective!.replace('ENFP', ''));
    });
  });
  it('gives all 16 types a different set of perspectives', () => {
    const sets = mbtiTypes.map((mbti) => composeReading({ topic: 'general', cards: hermitFirst, person: { mbti } }).cards.map((c) => c.mbtiPerspective!.replaceAll(mbti, '')).join());
    expect(new Set(sets).size).toBe(16);
  });
  it('leaves out what it was not told', () => {
    const r = composeReading({ topic: 'love', cards: hermitFirst });
    expect(r.mbti).toBeUndefined();
    expect(r.birth).toBeUndefined();
    expect(r.cards.every((c) => !('mbtiPerspective' in c) && !('birthContext' in c))).toBe(true);
    expect(composeReading({ topic: 'love', cards: hermitFirst, person: { birth: { date: birth.date } } }).birth!.timeNote).toBeNull();
    expect(text(composeReading({ topic: 'love', cards: hermitFirst, person: { birth: { date: birth.date } } }))).not.toContain('เวลาเกิด');
  });
  it('refuses duplicate cards and short spreads', () => {
    expect(() => composeReading({ topic: 'love', cards: [...hermitFirst.slice(0, 4), hermitFirst[0]!] })).toThrow(/twice/);
    expect(() => composeReading({ topic: 'love', cards: hermitFirst.slice(0, 3) })).toThrow(/five/);
  });
  it('mentions all five cards in one story and avoids certainty', () => {
    const forbidden = /แน่นอนว่าจะ|ฟันธง|พรหมลิขิต|เนื้อคู่|จะต้องเกิด|รับประกัน|undefined|null|\{[a-z]\}/;
    for (let i = 0; i < 1500; i++) {
      const love = i % 3 === 0;
      const cards = drawCards(5);
      const mbti = mbtiTypes[i % 16]!;
      const r = composeReading({ topic: topics[i % 6]!.id, cards, person: { mbti, birth }, ...(love && { relationship: { kind: 'partner', other: { name: 'เมฆ', mbti: mbtiTypes[(i * 7) % 16]! } } }) });
      const story = r.narrative.join(' ');
      for (const c of cards) expect(story).toContain(getCardById(c.cardId).name);
      expect(forbidden.exec(text(r).replaceAll(':null', ''))?.[0]).toBeUndefined();
      const perspectives = r.cards.flatMap((c) => c.mbtiPerspective ?? []);
      expect(new Set(perspectives).size).toBe(perspectives.length);
      expect(r.guidance.length).toBeGreaterThanOrEqual(2);
    }
  });
  it('does not repeat meanings between cards', () => {
    const all = getAllCards().map((c) => c.upright.general);
    expect(new Set(all).size).toBe(78);
  });
});

describe('relationship', () => {
  it('always returns the seven sections', () => {
    for (const other of [{}, { mbti: 'ESTP' as const }, { birth: { date: '1990-07-01' } }]) {
      const r = analyseRelationship({ mbti: 'INFP' }, other, 'crush');
      expect(r.sections.map((s) => s.id)).toEqual(['overview', 'emotional', 'communication', 'strengths', 'conflicts', 'needs', 'growth']);
      expect(r.sections.every((s) => s.points.length > 0)).toBe(true);
    }
    expect(analyseRelationship({ mbti: 'INFP' }, {}, 'crush').note).toContain('อีกฝ่าย');
    expect(analyseRelationship({ mbti: 'INFP' }, { mbti: 'ESTP' }, 'crush').note).toBeNull();
  });
  it('explores every scenario with and without MBTI', () => {
    for (const id of scenarioIds) {
      const plain = exploreScenario(id, {}, {}, hermitFirst[0]!);
      const rich = exploreScenario(id, { mbti: 'INFJ' }, { mbti: 'ESTP' }, hermitFirst[0]!);
      expect(rich.positives.length).toBe(plain.positives.length + 1);
      expect(exploreScenario(id, { mbti: 'INFJ' }, { mbti: 'INFJ' }, hermitFirst[0]!).challenges).not.toEqual(rich.challenges);
      expect(plain.reflection.text).toContain('The Hermit');
      expect(JSON.stringify(rich)).not.toMatch(/\{[ab]\}/);
    }
  });
});

describe('provider fallback', () => {
  const base = composeReading({ topic: 'general', cards: hermitFirst });
  it('uses a good answer and falls back on errors, bad data and timeouts', async () => {
    expect((await enhanceReading(base, { name: 'x', rewrite: async () => ({ summary: 'สรุป', narrative: ['เรื่อง'] }) })).narrative).toEqual(['เรื่อง']);
    expect(await enhanceReading(base, { name: 'x', rewrite: async () => { throw new Error('down'); } })).toBe(base);
    expect(await enhanceReading(base, { name: 'x', rewrite: async () => ({ summary: '', narrative: [] }) })).toBe(base);
    expect(await enhanceReading(base, { name: 'x', rewrite: () => new Promise(() => {}) }, 20)).toBe(base);
    expect(await enhanceReading(base, null)).toBe(base);
  });
});
