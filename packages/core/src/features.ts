import type { Reading, ReadingInput } from './reading/types.ts';
import { getMbti } from './mbti/profiles.ts';

export const featureIds = ['mbti', 'whatIf', 'relationship'] as const;
export type FeatureId = (typeof featureIds)[number];
export type Features = Readonly<Record<FeatureId, boolean>>;

/**
 * What the public can use. This is the one place to open a feature: set it to true.
 * Standard tarot is the product itself, so it has no switch.
 */
export const releaseFeatures: Features = {
  /** Personality profiles, comparison, and the MBTI view inside a reading. */
  mbti: false,
  /** Alternative scenarios for two people. */
  whatIf: false,
  /** Two-person readings. */
  relationship: false,
};

/** Adds features to the release for development and tests: 'all', or names such as 'mbti,whatIf'. */
export function resolveFeatures(extra = ''): Features {
  const wanted = extra.split(',').map((s) => s.trim()).filter(Boolean);
  const unknown = wanted.find((w) => w !== 'all' && !featureIds.includes(w as FeatureId));
  if (unknown) throw new Error(`Unknown feature "${unknown}". Use: all, ${featureIds.join(', ')}`);
  return Object.fromEntries(featureIds.map((id) => [id, releaseFeatures[id] || wanted.includes('all') || wanted.includes(id)])) as Features;
}

/** Drops MBTI from a request while it is locked, so an old profile cannot bring it back. */
export function allowedInput(input: ReadingInput, features: Features): ReadingInput {
  if (features.mbti || !input.person?.mbti) return input;
  const { mbti: _, ...person } = input.person;
  return { ...input, person };
}

/** Removes everything MBTI added to a finished reading. */
export function withoutMbti({ mbti, ...reading }: Reading): Reading {
  const step = mbti && getMbti(mbti).facets.step;
  return {
    ...reading,
    cards: reading.cards.map(({ mbtiPerspective: _, ...card }) => card),
    strengths: reading.strengths.filter((s) => !mbti || !s.startsWith(`${mbti}: `)),
    guidance: reading.guidance.filter((s) => s !== step),
  };
}
