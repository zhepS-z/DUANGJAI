import type { Reading } from '../reading/types.ts';

/**
 * Optional prose layer. A provider may rewrite the summary and narrative of a finished reading.
 * It never chooses cards or meanings. Implementations belong on the server, next to their keys.
 */
export interface InterpretationProvider {
  readonly name: string;
  rewrite(reading: Reading, signal: AbortSignal): Promise<{ summary: string; narrative: string[] }>;
}

/** Returns the rule-based reading unchanged when the provider is slow, fails or replies badly. */
export async function enhanceReading(reading: Reading, provider: InterpretationProvider | null, timeoutMs = 12_000): Promise<Reading> {
  if (!provider) return reading;
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const timeout = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    const { summary, narrative } = await Promise.race([provider.rewrite(reading, signal), timeout]);
    if (typeof summary !== 'string' || !summary.trim() || !Array.isArray(narrative) || !narrative.length || !narrative.every((p) => typeof p === 'string' && p.trim())) return reading;
    return { ...reading, summary, narrative, engine: `${reading.engine}+${provider.name}` };
  } catch {
    return reading;
  }
}
