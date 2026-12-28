import { getMbti } from '../mbti/profiles.ts';
import type { Reading } from './types.ts';

/** What a stranger with a shared link may see: no names, birth details, MBTI or relationship profile. */
export function redact({ relationship: _r, birth: _b, mbti, ...reading }: Reading): Reading {
  const step = mbti && getMbti(mbti).facets.step;
  return {
    ...reading,
    cards: reading.cards.map(({ birthContext: _, mbtiPerspective: _m, ...card }) => card),
    strengths: reading.strengths.filter((s) => !mbti || !s.startsWith(`${mbti}: `)),
    guidance: reading.guidance.filter((s) => s !== step),
  };
}
