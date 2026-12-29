import { deckCards, type DeckId } from './decks.ts';
import type { Orientation } from './types.ts';

export interface DrawnCard { cardId: string; orientation: Orientation }
/** Returns an integer in [0, max). Injected in tests. */
export type RandomInt = (max: number) => number;

/** Unbiased crypto randomness: values past the last full multiple of max are redrawn. */
export const cryptoRandomInt: RandomInt = (max) => {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0]! >= limit);
  return buffer[0]! % max;
};

/** Fisher-Yates over the chosen deck; each card also gets an orientation. */
export function shuffleDeck(random: RandomInt = cryptoRandomInt, deckId: DeckId = 'full'): DrawnCard[] {
  const deck = deckCards(deckId).map<DrawnCard>((c) => ({ cardId: c.id, orientation: random(2) ? 'reversed' : 'upright' }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

/** Drawing from the top of a shuffled deck cannot repeat a card. */
export const drawCards = (count: number, random?: RandomInt) => shuffleDeck(random).slice(0, count);

export const hasDuplicates = (cards: readonly { cardId: string }[]) => new Set(cards.map((c) => c.cardId)).size !== cards.length;
