import { glob, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DEFINED = /\b(?:Given|When|Then)\(\s*(['"`])(.+?)\1\s*,/gs;

/** The files that define each step, by its words. */
export async function steps(root: string): Promise<Map<string, string[]>> {
  const found = new Map<string, string[]>();
  const places = [
    'packages/*/__features__/steps/**/*.steps.ts',
    'packages/testing/src/features/steps/*.steps.ts',
  ];
  for await (const file of glob(places, { cwd: root })) {
    for (const [, , words = ''] of (await readFile(join(root, file), 'utf8')).matchAll(DEFINED)) {
      found.set(words, [...(found.get(words) ?? []), file]);
    }
  }
  return found;
}
