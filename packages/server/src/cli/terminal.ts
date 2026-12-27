/** The terminal a `t-flow` command was run in: where it says what it did, and what went wrong. */
export abstract class Terminal {
  abstract say(line: string): void;
  abstract complain(line: string): void;
}

/** The terminal of this process: its standard output and its standard error. */
export class ProcessTerminal extends Terminal {
  say(line: string): void {
    process.stdout.write(`${line}\n`);
  }

  complain(line: string): void {
    process.stderr.write(`${line}\n`);
  }
}
