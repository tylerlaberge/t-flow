import { basename } from 'node:path';

/** What every version has in the path of an attached file, before its id. */
const FILES = '/files/';
/** More than any id has, and more than any path. */
const MOST_ID = 80;
const MOST_PATH = 4_096;

/** What may stand before a path where it is in a sentence or in a command. */
const BEFORE_A_PATH = [' ', '"', "'", '`', '=', '(', '<', '>'];

/** Where a file is from now on, by the id it had. `null`: it is none that this text may speak of. */
export type PlaceOf = (was: string) => { name: string; path: string } | null;

/**
 * A text for an agent with the paths of attached files in it as they are now. It was written by an earlier
 * version, which kept them in a folder of the repository: `- run.log: /code/switchyard/.git/t-flow/files/…`.
 *
 * It is read once from the start to the end, with no expression that could be made to try for ever.
 */
export function withNewPlaces(text: string, placeOf: PlaceOf): string {
  const parts: string[] = [];
  let done = 0;
  for (let at = text.indexOf(FILES); at !== -1; at = text.indexOf(FILES, at + 1)) {
    const from = at + FILES.length;
    const was = text.slice(from, from + MOST_ID).split('/', 1)[0] ?? '';
    const place = placeOf(was);
    const rest = place && `${was}/${basename(place.name) || 'file'}`;
    if (!place || !rest || !text.startsWith(rest, from)) continue;
    const begins = beginningOfPath(text.slice(Math.max(done, at - MOST_PATH), at));
    if (begins === null) continue;
    parts.push(text.slice(done, at - begins), place.path);
    done = from + rest.length;
  }
  return parts.join('') + text.slice(done);
}

/**
 * How many characters before its end a path began. A folder in it may have any name, with spaces in it too.
 * In a list of files the path is all that follows the name of the file. Anywhere else, as in a command, the
 * nearest place where one can begin is taken: what stands before that is not the path's.
 */
function beginningOfPath(before: string): number | null {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  // `- run.log: /code/…`. No name has a slash in it, so the first one begins the path.
  const first = line.indexOf('/');
  if (line.startsWith('- ') && line.slice(0, first).endsWith(': ')) return line.length - first;
  const nearest = Math.max(...BEFORE_A_PATH.map((mark) => line.lastIndexOf(`${mark}/`)));
  if (nearest !== -1) return line.length - nearest - 1;
  return line.startsWith('/') ? line.length : null;
}
