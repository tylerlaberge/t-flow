import { isAbsolute, join } from 'node:path';
import { Refusal } from '../errors/refusal.js';

/** The home of whoever types, as a shell reads it. */
const FROM_HOME = /^~(?=\/|$)/;

/**
 * The whole path of a folder that a human typed into the app, where no shell has read it: `~/code/ledger`
 * is in their home. Refuses what would name another folder in every place that it is read from.
 */
export function wholePathOf(typed: string, userHome: string): string {
  const path = FROM_HOME.test(typed) ? join(userHome, typed.replace(FROM_HOME, '')) : typed;
  if (isAbsolute(path) && !path.includes('\0')) return path;
  throw new Refusal('invalid_input', 'Give the whole path of the folder, from / or from ~/.');
}
