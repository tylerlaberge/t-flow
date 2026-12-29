import { constants } from 'node:fs';
import { lstat, open, readFile, stat } from 'node:fs/promises';

// What is at a place on the disk. That nothing is there is an answer. That the disk would not say is
// none, and throws: taken for the same, it has a board begun anew beside the one that is there.

/** The words by which a disk says that nothing is at a place. */
const NOTHING_THERE = ['ENOENT', 'ENOTDIR'];
/** What a link is answered with, when it is not to be followed. */
const A_LINK = ['ELOOP', 'EMLINK'];

/**
 * The file itself and never what a link in its place leads to, and without waiting for one that
 * only looks like a file.
 */
const AS_IT_LIES = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

const codeOf = (error: unknown) =>
  error instanceof Error && 'code' in error ? String(error.code) : '';

/** Whether an error says no more than that nothing is there. */
export const saysNothingIsThere = (error: unknown) => NOTHING_THERE.includes(codeOf(error));

/** Whether anything is there, though it be a link that leads nowhere. */
export function isThere(path: string): Promise<boolean> {
  return orNothing(lstat(path), () => true);
}

/** Whether a link is there, wherever it leads. */
export function isLink(path: string): Promise<boolean> {
  return orNothing(lstat(path), (found) => found.isSymbolicLink());
}

/** Whether a folder is there, or a link to one. */
export function isFolder(path: string): Promise<boolean> {
  return orNothing(stat(path), (found) => found.isDirectory());
}

/** Whether something is there that is no folder, or a link to such a thing. */
export function isNoFolder(path: string): Promise<boolean> {
  return orNothing(stat(path), (found) => !found.isDirectory());
}

/**
 * What a small file holds that somebody else may have made. `null`: nothing is there, or it is a
 * link, or no file at all, or larger than any such file is.
 */
export async function readAsItLies(path: string, mostBytes: number): Promise<Buffer | null> {
  let file: Awaited<ReturnType<typeof open>>;
  try {
    file = await open(path, AS_IT_LIES);
  } catch (error) {
    if (saysNothingIsThere(error) || A_LINK.includes(codeOf(error))) return null;
    throw error;
  }
  try {
    const found = await file.stat();
    return found.isFile() && found.size <= mostBytes ? await file.readFile() : null;
  } finally {
    await file.close();
  }
}

/**
 * What a file of the developer's says, wherever they keep it: a link is followed. `null`: nothing is there.
 * A link that leads nowhere is something, and so is what cannot be read: both throw.
 */
export async function readThrough(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (!saysNothingIsThere(error)) throw error;
    if (await isThere(path)) throw new Error('it is a link that leads nowhere');
    return null;
  }
}

/** Opens a file for reading that has to be one, and no link to one. */
export async function openAsItLies(path: string) {
  const file = await open(path, AS_IT_LIES);
  if ((await file.stat()).isFile()) return file;
  await file.close();
  throw new Error(`${path} is no file.`);
}

async function orNothing<Found>(
  asked: Promise<Found>,
  answer: (found: Found) => boolean,
): Promise<boolean> {
  try {
    return answer(await asked);
  } catch (error) {
    if (saysNothingIsThere(error)) return false;
    throw error;
  }
}
