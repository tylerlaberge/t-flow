import { Database } from '../store/database.js';
import { MIGRATIONS_OF_ONE_REPOSITORY } from '../store/migrations/index.js';
import { CannotTakeBoard } from './cannot-take-board.js';

/** One thing a database is made of, as SQLite has it written down. */
export interface Made {
  type: string;
  name: string;
  tbl_name: string;
  sql: string | null;
}

/** Reads all that a database is made of, and nothing else of it. */
const WHAT_IT_IS_MADE_OF = 'SELECT type, name, tbl_name, sql FROM main.sqlite_schema';

/** A board as one version made it. */
interface Shape {
  /** The changes that version had made to it, by their numbers. */
  changes: string;
  made: string;
}

const NOT_OURS = 'it was not made by T-Flow';
let shapes: readonly Shape[] | null = null;

/**
 * Refuses a board that is made of anything but what T-Flow itself makes one of: these tables, with
 * these columns, and nothing more. SQLite can keep programs in a database. A view answers whatever its
 * writer likes, and may never come to an end, and a trigger acts by itself. So this comes before
 * anything is asked of a board that a repository brought. `changes`: those it says it had, by their
 * numbers, which have to be the ones that make a board so.
 */
export function refuseWhatIsNotOurs(made: readonly Made[], changes: readonly unknown[]): void {
  const [all, had] = [written(made), changes.join(' ')];
  if (known().some((shape) => shape.made === all && shape.changes === had)) return;
  throw new CannotTakeBoard(NOT_OURS);
}

/** The same, for a board that is open. Its list of changes is not read before it is known for one. */
export function refuseIfNotOurs(board: Database): void {
  const made = readMade(board);
  const all = written(made);
  if (!known().some((shape) => shape.made === all)) throw new CannotTakeBoard(NOT_OURS);
  refuseWhatIsNotOurs(made, changesOf(board));
}

function readMade(board: Database): Made[] {
  return board.all(WHAT_IT_IS_MADE_OF).map(({ type, name, tbl_name, sql }) => ({
    type: String(type),
    name: String(name),
    tbl_name: String(tbl_name),
    sql: sql === null ? null : String(sql),
  }));
}

/**
 * What each version that kept a board in a repository made one of: found by making one. A server that
 * was killed at its very first start may have left one with nothing in it yet.
 */
function known(): readonly Shape[] {
  shapes ??= [
    { changes: '', made: written([]) },
    ...Array.from({ length: MIGRATIONS_OF_ONE_REPOSITORY.length + 1 }, (_, count) => {
      const board = new Database(':memory:');
      board.migrate(MIGRATIONS_OF_ONE_REPOSITORY.slice(0, count));
      const shape = { changes: changesOf(board).join(' '), made: written(readMade(board)) };
      board.close();
      return shape;
    }),
  ];
  return shapes;
}

function changesOf(board: Database): unknown[] {
  if (!board.has('migrations')) return [];
  return board.all('SELECT id FROM migrations ORDER BY id').map(({ id }) => id);
}

/** All of it as one text, in one order, where only the spaces between words may differ. */
const written = (made: readonly Made[]) =>
  made
    .map(({ type, name, tbl_name, sql }) =>
      [type, name, tbl_name, sql?.replaceAll(/\s+/g, ' ').trim() ?? ''].join(' | '),
    )
    .sort()
    .join('\n');
