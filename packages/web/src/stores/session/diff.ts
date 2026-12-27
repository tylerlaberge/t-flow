/** One row of a diff, as the table of its lines draws it. */
export type DiffRow =
  /** The `@@ -54,3 +54,4 @@` line that says where a run of changes sits in the file. */
  | { kind: 'hunk'; text: string }
  | {
      kind: 'context' | 'added' | 'removed';
      oldLine: number | null;
      newLine: number | null;
      code: string;
    };

const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

/** The lines that name the files of a diff, which the table's own name already says. */
const isFileHeader = (line: string) =>
  line.startsWith('diff ') ||
  line.startsWith('index ') ||
  line.startsWith('--- ') ||
  line.startsWith('+++ ');

/** Reads a unified diff into rows, numbering each line as it stands in the old and the new file. */
export function readDiff(diff: string): DiffRow[] {
  const rows: DiffRow[] = [];
  let oldLine = 0;
  let newLine = 0;
  for (const line of diff.split('\n')) {
    const hunk = HUNK.exec(line);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      rows.push({ kind: 'hunk', text: line });
    } else if (isFileHeader(line) || line.startsWith('\\')) {
      // Said by the table's name, or a note about a missing newline: neither is a line of code.
    } else if (line.startsWith('+')) {
      rows.push({ kind: 'added', oldLine: null, newLine, code: line.slice(1) });
      newLine += 1;
    } else if (line.startsWith('-')) {
      rows.push({ kind: 'removed', oldLine, newLine: null, code: line.slice(1) });
      oldLine += 1;
    } else {
      rows.push({ kind: 'context', oldLine, newLine, code: line.slice(1) });
      oldLine += 1;
      newLine += 1;
    }
  }
  return rows;
}

/** A row in words, as a screen reader hears it: "Added, line 55: return x;". */
export function diffRowName(row: Exclude<DiffRow, { kind: 'hunk' }>): string {
  switch (row.kind) {
    case 'added':
      return `Added, line ${row.newLine}: ${row.code}`;
    case 'removed':
      return `Removed, line ${row.oldLine}: ${row.code}`;
    case 'context':
      return `Line ${row.newLine}: ${row.code}`;
    default:
      return row.kind satisfies never;
  }
}
