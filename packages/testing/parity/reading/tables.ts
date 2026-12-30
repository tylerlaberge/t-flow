import { glob, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** A row of a table: an old test, and a scenario that covers it or the reason why none does. */
export interface Row {
  /** Where the row is: `first-areas.md:12`. */
  at: string;
  file: string;
  /** Empty in a row for a whole file, whose tests have no scenario for one reason. */
  test: string;
  /** Empty where no scenario covers the test. */
  feature: string;
  scenario: string;
}

const NOT_COVERED = 'Not covered: ';

/**
 * The rows of every table. A heading names the file whose tests follow. A test that several scenarios
 * cover has a row for each, and its name in the first alone. A table of files has one row for each.
 */
export async function tables(folder: string): Promise<Row[]> {
  const rows: Row[] = [];
  for await (const name of glob('*.md', { cwd: folder })) {
    let file = '';
    let test = '';
    let isOfFiles = false;
    const lines = (await readFile(join(folder, name), 'utf8')).split('\n');
    for (const [index, line] of lines.entries()) {
      if (line.startsWith('## ')) file = line.slice(3).trim();
      const cells = cellsOf(line);
      if (cells === null) continue;
      const at = `${name}:${index + 1}`;
      const [first = '', second = '', third = ''] = cells;
      if (first === 'Test' || first === 'File') {
        isOfFiles = first === 'File';
      } else if (isOfFiles) {
        rows.push({ at, file: first, test: '', feature: '', scenario: second });
      } else {
        test = first || test;
        rows.push({ at, file, test, feature: second, scenario: third });
      }
    }
  }
  return rows;
}

/** Whether a row says why its test has no scenario. */
export function saysWhyNot(row: Row): boolean {
  return (
    row.feature === '' &&
    row.scenario.length > NOT_COVERED.length &&
    row.scenario.startsWith(NOT_COVERED)
  );
}

/** The cells of a line, as they read on the page, or null for a line that holds none. */
function cellsOf(line: string): string[] | null {
  if (!line.startsWith('|') || /^\|[\s|:-]+$/.test(line)) return null;
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\([|<*_`#])/g, '$1'));
}
