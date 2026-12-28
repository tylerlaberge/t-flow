import { access } from 'node:fs/promises';

// Node reads files on four threads, unless it is told of more before it reads the first. A read on a disk
// that does not answer, such as a network drive that lost its network, holds its thread for as long as
// that lasts. T-Flow looks at every repository of the board again and again: four on such a drive would
// leave no thread to read anything else, for every other repository as well.

const NAME = 'UV_THREADPOOL_SIZE';
const before = process.env[NAME];
if (before === undefined) {
  process.env[NAME] = '64';
  await access('/').catch(() => {});
  // Agents get the environment of T-Flow, and what they run is to be as it would be without it.
  delete process.env[NAME];
}
