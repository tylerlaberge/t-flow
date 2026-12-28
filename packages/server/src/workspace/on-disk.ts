import { realpath } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { saysNothingIsThere } from '../system/what-is-there.js';

/**
 * Where a path is once links are followed. What is still to be made is not there yet: its nearest
 * folder that is gives the place, and the rest is taken as written.
 */
export async function onDisk(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    if (!saysNothingIsThere(error)) throw error;
    const parent = dirname(path);
    return parent === path ? path : join(await onDisk(parent), basename(path));
  }
}
