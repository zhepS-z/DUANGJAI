import type { Element, Meanings, Suit, TarotCard, ThemeId } from '../types.ts';

export type CardText = Omit<TarotCard, 'artwork'>;
/** general, love, career, finance, personal growth */
export type Five = [string, string, string, string, string];

const meanings = ([general, love, career, finance, personal_growth]: Five): Meanings => ({ general, love, career, finance, personal_growth });
const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const pad = (n: number) => String(n).padStart(2, '0');

export function major(
  rank: number, name: string, name_th: string, element: Element, keywords: string[], themes: ThemeId[], tone: [number, number],
  symbolism: string[], up: Five, rev: Five,
): CardText {
  return {
    id: `major-${pad(rank)}`, slug: slugify(name), name, name_th, arcana: 'major', suit: null, rank, keywords, element, symbolism,
    associated_themes: themes, tone: { upright: tone[0], reversed: tone[1] }, upright: meanings(up), reversed: meanings(rev),
  };
}

const suits: Record<Suit, { en: string; th: string; element: Element }> = {
  wands: { en: 'Wands', th: 'ไม้เท้า', element: 'fire' },
  cups: { en: 'Cups', th: 'ถ้วย', element: 'water' },
  swords: { en: 'Swords', th: 'ดาบ', element: 'air' },
  pentacles: { en: 'Pentacles', th: 'เหรียญ', element: 'earth' },
};
const ranks = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];
const courts = ['มหาดเล็ก', 'อัศวิน', 'ราชินี', 'ราชา'];

export type MinorRow = [keywords: string[], themes: ThemeId[], tone: [number, number], symbolism: string[], up: Five, rev: Five];

export function minorSuit(suit: Suit, rows: MinorRow[]): CardText[] {
  const { en, th, element } = suits[suit];
  return rows.map(([keywords, themes, tone, symbolism, up, rev], i) => {
    const rank = i + 1;
    const name = `${ranks[i]} of ${en}`;
    const name_th = rank === 1 ? `เอซ${th}` : rank > 10 ? `${courts[rank - 11]}${th}` : `${rank} ${th}`;
    return {
      id: `${suit}-${pad(rank)}`, slug: slugify(name), name, name_th, arcana: 'minor', suit, rank, keywords, element, symbolism,
      associated_themes: themes, tone: { upright: tone[0], reversed: tone[1] }, upright: meanings(up), reversed: meanings(rev),
    };
  });
}
