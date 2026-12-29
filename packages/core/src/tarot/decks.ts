import { findCard, getAllCards, getMajorArcana } from './repository.ts';
import type { TarotCard } from './types.ts';

export const deckIds = ['full', 'majors'] as const;
export type DeckId = (typeof deckIds)[number];
export const isDeckId = (id: unknown): id is DeckId => deckIds.includes(id as DeckId);
/** Major Arcana come first in the full deck, so card indexes agree between decks. */
export const deckCards = (deck: DeckId): readonly TarotCard[] => (deck === 'majors' ? getMajorArcana() : getAllCards());
export const inDeck = (deck: DeckId, cardId: string) => deck === 'full' || findCard(cardId)?.arcana === 'major';
