import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Record<string, unknown>;

// Vercel reads vercel.json only from the project's Root Directory, so there is one for each possible choice
it('deploys the same site from the repository root and from apps/web', () => {
  const { outputDirectory: fromRoot, ...root } = read('../../../vercel.json');
  const { outputDirectory: fromApp, ...app } = read('../vercel.json');
  expect(app).toEqual(root);
  expect(fromRoot).toBe(`apps/web/${fromApp}`);
});
