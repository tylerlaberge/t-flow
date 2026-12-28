import { DatabaseSync } from 'node:sqlite';

// A program of its own: it opens the board that a repository brought, says what that is made of, which
// changes it says it had, how many rows it has, and whether its file is whole, and ends. T-Flow runs it
// before it opens such a board itself. The file may have been made by somebody who knows how to keep
// SQLite busy for ever, or how to have it fall over. That is then this program, which is ended when it
// takes too long, and not the one server that every agent hangs on.
//
// It is run as it is, so it takes nothing from the rest of T-Flow.

const [file = ''] = process.argv.slice(2);
const board = new DatabaseSync(file, { readOnly: true });
const made = board.prepare('SELECT type, name, tbl_name, sql FROM main.sqlite_schema').all();
const [found] = board.prepare('PRAGMA integrity_check(1)').all();
const isListed = made.some(({ type, name }) => type === 'table' && name === 'migrations');
const changes = isListed ? board.prepare('SELECT id FROM migrations ORDER BY id').all() : [];
const whole = found?.integrity_check ?? 'nothing';
const names = ['trust', 'work', 'handoffs', 'attachments', 'messages', 'entries', 'usage'];
const tables = names.filter((table) =>
  made.some(({ type, name }) => type === 'table' && name === table),
);
const rows = tables.map((table) => {
  const [counted] = board.prepare(`SELECT COUNT(*) AS count FROM ${table}`).all();
  return [table, Number(counted?.count)];
});
const seen = { made, changes: changes.map(({ id }) => id), whole, rows: Object.fromEntries(rows) };
process.stdout.write(JSON.stringify(seen));
board.close();
