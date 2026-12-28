import { basename } from 'node:path';

/** What every version has in the path of an attached file, before its id. */
const FILES = '/files/';
/** More than any id has, and more than any path. */
const MOST_ID = 80;
const MOST_PATH = 4_096;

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

/** How many characters before its end a path began. A folder in it may have spaces in its name. */
function beginningOfPath(before: string): number | null {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const afterItsName = line.lastIndexOf(': /');
  if (afterItsName !== -1) return line.length - afterItsName - 2;
  const afterAWord = Math.max(...[' ', '"', "'", '='].map((mark) => line.lastIndexOf(`${mark}/`)));
  if (afterAWord !== -1) return line.length - afterAWord - 1;
  return line.startsWith('/') ? line.length : null;
}
