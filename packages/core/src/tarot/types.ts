export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';
export type Element = 'fire' | 'water' | 'air' | 'earth';
export type Orientation = 'upright' | 'reversed';
export type MeaningKey = 'general' | 'love' | 'career' | 'finance' | 'personal_growth';
export type Topic = 'general' | 'love' | 'career' | 'finance' | 'growth' | 'direction';
export type ThemeId =
  | 'beginnings' | 'action' | 'intuition' | 'nurture' | 'structure' | 'tradition' | 'choice' | 'courage' | 'solitude' | 'change'
  | 'truth' | 'pause' | 'balance' | 'attachment' | 'upheaval' | 'hope' | 'illusion' | 'joy' | 'completion' | 'connection'
  | 'conflict' | 'grief' | 'work' | 'burden' | 'communication' | 'security' | 'generosity' | 'passion';

export type Meanings = Record<MeaningKey, string>;

export interface CardArtwork {
  front: string;
  back: string;
  /** Raster widths the renderer should request; sources are vector. */
  thumbnailWidth: number;
  fullWidth: number;
}

export interface TarotCard {
  id: string;
  slug: string;
  name: string;
  name_th: string;
  arcana: 'major' | 'minor';
  suit: Suit | null;
  rank: number;
  keywords: string[];
  upright: Meanings;
  reversed: Meanings;
  symbolism: string[];
  element: Element;
  associated_themes: ThemeId[];
  /** Emotional weight per orientation, -2 (heavy) to 2 (light). Used to describe how a spread moves. */
  tone: { upright: number; reversed: number };
  artwork: CardArtwork;
}
