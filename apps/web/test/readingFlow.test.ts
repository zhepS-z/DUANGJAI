import { describe, expect, it } from 'vitest';
import { applyChoices, emptySession, isReady, reachableStep, type Session } from '../src/state/reading.ts';

const drawn = [{ cardId: 'major-01', orientation: 'upright' as const }];
const done: Session = { ...emptySession, mode: 'pick', topic: 'career', deck: 'majors', cards: drawn, savedId: 'x' };

describe('guided reading flow', () => {
  it('opens each step only after the one before it is answered', () => {
    expect(reachableStep('setup', emptySession)).toBe('mode');
    expect(reachableStep('topic', emptySession)).toBe('mode');
    expect(reachableStep('setup', { ...emptySession, mode: 'pick' })).toBe('topic');
    expect(reachableStep('setup', { ...emptySession, mode: 'pick', topic: 'love' })).toBe('setup');
    expect(reachableStep(null, done)).toBe('mode');
    expect(reachableStep('nonsense', done)).toBe('mode');
  });
  it('asks a relationship reading about the person, not a topic', () => {
    expect(reachableStep('setup', { ...done, mode: 'love' })).toBe('topic');
    expect(reachableStep('setup', { ...done, mode: 'love', relationshipType: 'ex' })).toBe('setup');
  });
  it('is ready only with every answer', () => {
    expect(isReady(done)).toBe(true);
    expect(isReady({ ...done, deck: null })).toBe(false);
    expect(isReady({ ...done, mode: 'love' })).toBe(false);
  });
  it('clears drawn cards when an answer changes, and keeps every other answer', () => {
    for (const patch of [{ mode: 'love' }, { topic: 'finance' }, { deck: 'full' }] as const) {
      const next = { ...done, ...applyChoices(done, patch) };
      expect(next).toMatchObject({ topic: 'career', deck: 'majors', ...patch, cards: [], savedId: null });
    }
  });
  it('keeps the cards when the same answer is chosen again', () => expect({ ...done, ...applyChoices(done, { mode: 'pick' }) }).toEqual(done));
});
