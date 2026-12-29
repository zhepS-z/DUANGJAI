import { describe, expect, it } from 'vitest';
import { allowedInput, composeReading, featureIds, releaseFeatures, resolveFeatures, withoutMbti, type ReadingInput } from '../src/index.ts';

const input: ReadingInput = { topic: 'career', cards: ['major-01', 'cups-02', 'swords-03', 'wands-04', 'major-17'].map((cardId) => ({ cardId, orientation: 'upright' })), person: { name: 'ฟ้า', mbti: 'INFJ', birth: { date: '1998-04-08' } } };

describe('features', () => {
  it('locks the advanced features in the public release', () => {
    expect(releaseFeatures).toEqual({ mbti: false, whatIf: false, relationship: false });
    expect(resolveFeatures()).toEqual(releaseFeatures);
    expect(resolveFeatures('')).toEqual(releaseFeatures);
  });
  it('opens features one by one or all together, and refuses typos', () => {
    expect(resolveFeatures(' whatIf ')).toEqual({ ...releaseFeatures, whatIf: true });
    expect(Object.values(resolveFeatures('all'))).toEqual(featureIds.map(() => true));
    expect(() => resolveFeatures('mbit')).toThrow('Unknown feature');
  });
  it('drops MBTI from requests only while it is locked, and keeps the rest', () => {
    expect(allowedInput(input, resolveFeatures('mbti'))).toEqual(input);
    expect(allowedInput(input, releaseFeatures).person).toEqual({ name: 'ฟ้า', birth: { date: '1998-04-08' } });
  });
  it('strips a finished reading to exactly what it would have been without MBTI', () =>
    expect(withoutMbti(composeReading(input))).toEqual(composeReading(allowedInput(input, releaseFeatures))));
});
