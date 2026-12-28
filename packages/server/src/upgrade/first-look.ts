import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { StateFolder } from '../server/state-folder.js';
import { type Commands, TOOK_TOO_LONG } from '../system/commands.js';
import { inOneLine } from '../text/in-one-line.js';
import { CannotTakeBoard } from './cannot-take-board.js';
import { refuseWhatIsNotOurs } from './old-schema.js';

/** The program that looks. It has the ending of this file: `.js` where T-Flow is built. */
const LOOKER = fileURLToPath(
  new URL(
    `./look-at-board${import.meta.url.slice(import.meta.url.lastIndexOf('.'))}`,
    import.meta.url,
  ),
);
/** Time enough for a board of many gigabytes. */
const LOOKS_WITHIN_MS = 3 * 60_000;

/** How many rows of each kind a board may bring. */
const MOST_ROWS = {
  trust: 20,
  work: 20_000,
  handoffs: 500_000,
  attachments: 500_000,
  messages: 500_000,
  entries: 5_000_000,
  usage: 5_000_000,
} as const;

const Seen = z.object({
  made: z.array(
    z.object({
      type: z.string(),
      name: z.string(),
      tbl_name: z.string(),
      sql: z.string().nullable(),
    }),
  ),
  changes: z.array(z.unknown()),
  whole: z.string(),
  rows: z.record(z.string(), z.number()),
});

/**
 * Looks at the board in a repository's git folder through a program of its own, before this one opens
 * it. Throws a `CannotTakeBoard` unless it is whole, and made of what T-Flow makes a board of.
 */
export async function lookFirst(commands: Commands, folder: StateFolder): Promise<void> {
  // SQLite would end such a change when it opens the board, by what is written there: in any file it names.
  if (await folder.isHalfChanged()) {
    throw new CannotTakeBoard('a change to it was left half done, in t-flow.db-journal beside it');
  }
  const args = ['--no-warnings', LOOKER, folder.database];
  const looked = await commands.run(process.execPath, args, {
    cwd: dirname(LOOKER),
    within: LOOKS_WITHIN_MS,
  });
  if (!looked.ran || looked.exitCode === TOOK_TOO_LONG) {
    throw new CannotTakeBoard('looking at it did not come to an end');
  }
  if (looked.exitCode !== 0) {
    const why = /^Error: (.+)$/m.exec(looked.stderr)?.[1] ?? 'it is no database';
    throw new CannotTakeBoard(`it cannot be opened: ${inOneLine(why)}`);
  }
  const { made, changes, whole, rows } = Seen.parse(JSON.parse(looked.stdout));
  if (whole !== 'ok') throw new CannotTakeBoard(`its file is damaged: ${inOneLine(whole)}`);
  refuseWhatIsNotOurs(made, changes);
  refuseTooMuch(rows);
}

/**
 * Refuses a board with more rows than years of work leave, by far. The one server reads all of them. An
 * honest board says of a few places that it is trusted there, as many as the repository was moved to. One
 * that names thousands guesses where it will be.
 */
function refuseTooMuch(rows: Readonly<Record<string, number>>): void {
  for (const [table, most] of Object.entries(MOST_ROWS)) {
    if ((rows[table] ?? 0) <= most) continue;
    throw new CannotTakeBoard(`it holds more than any T-Flow kept: ${table}`);
  }
}
