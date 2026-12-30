import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

/** Every file in a folder and in those within it, by its path from there, and byte for byte. */
export async function contentsOf(folder: string): Promise<Record<string, string>> {
  const all = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = all.filter((entry) => !entry.isDirectory());
  const read = files.map(async ({ parentPath, name }): Promise<[string, string]> => {
    const path = join(parentPath, name);
    return [relative(folder, path), await readFile(path, 'base64')];
  });
  return Object.fromEntries(await Promise.all(read));
}
