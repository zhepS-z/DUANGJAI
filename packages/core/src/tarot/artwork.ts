import type { CardArtwork } from './types.ts';

/** The only place that knows where card images live. Swap decks here without touching meanings. */
export const CARD_BACK = '/cards/back.svg';

export const artworkFor = (cardId: string): CardArtwork => ({
  front: `/cards/${cardId}.svg`,
  back: CARD_BACK,
  thumbnailWidth: 156,
  fullWidth: 600,
});
