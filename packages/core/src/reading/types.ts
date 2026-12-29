import type { BirthInput } from '../birth/birth.ts';
import type { MbtiType } from '../mbti/profiles.ts';
import type { DeckId } from '../tarot/decks.ts';
import type { DrawnCard } from '../tarot/draw.ts';
import type { Orientation, ThemeId, Topic } from '../tarot/types.ts';
import type { RelationshipAnalysis } from '../relationship/analysis.ts';

export type RelationshipKind = 'crush' | 'interest' | 'partner' | 'ex';
export interface Person { name?: string; birth?: BirthInput; mbti?: MbtiType }
export interface ReadingInput {
  topic: Topic;
  cards: DrawnCard[];
  /** The deck the cards came from. Full when omitted. */
  deck?: DeckId;
  person?: Person;
  /** Present only for relationship readings. */
  relationship?: { kind: RelationshipKind; other: Person };
}

export interface CardReading {
  cardId: string;
  orientation: Orientation;
  position: { id: string; label: string; hint: string };
  theme: ThemeId;
  symbolism: string;
  /** Traditional meaning for this orientation and topic, exactly as stored in the database. */
  traditionalMeaning: string;
  /** The meaning told through its position. */
  interpretation: string;
  /** Omitted without MBTI. */
  mbtiPerspective?: string;
  /** Omitted without a birth date, or when it adds nothing to this card. */
  birthContext?: string;
}

export interface Reading {
  engine: string;
  spread: 'five-card' | 'relationship';
  topic: Topic;
  /** Only recorded when it is not the full deck. */
  deck?: DeckId;
  summary: string;
  cards: CardReading[];
  narrative: string[];
  strengths: string[];
  challenges: string[];
  reflectionQuestions: string[];
  guidance: string[];
  mbti?: MbtiType;
  birth?: { headline: string; detail: string; timeNote: string | null; birthCardId: string };
  relationship?: RelationshipAnalysis;
}
