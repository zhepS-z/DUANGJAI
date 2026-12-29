import { withoutMbti } from '../features.ts';
import type { Reading } from './types.ts';

/** What a stranger with a shared link may see: no names, birth details, MBTI or relationship profile. */
export function redact(full: Reading): Reading {
  const { relationship: _r, birth: _b, ...reading } = withoutMbti(full);
  return { ...reading, cards: reading.cards.map(({ birthContext: _, ...card }) => card) };
}
