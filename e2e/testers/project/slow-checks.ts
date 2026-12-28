import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The slow checks of a project: the program `check`, which agents run and a test holds open. Each
 * run has a label, by which the test ends it.
 */
export class SlowChecks {
  constructor(
    /** The folder the program and the test speak through. */
    readonly folder: string,
  ) {
    mkdirSync(folder, { recursive: true });
  }

  /** The labels of the checks that run at this moment, in the order of the alphabet. */
  running(): string[] {
    const over = this.labelled('over');
    return this.labelled('runs').filter((label) => !over.includes(label));
  }

  /** The labels of every check that has started, in the order they did. */
  started(): string[] {
    try {
      return readFileSync(join(this.folder, 'started'), 'utf8').split('\n').filter(Boolean);
    } catch {
      return [];
    }
  }

  /** Lets a check come to its end, with this exit code. */
  end(label: string, exitCode = 0): void {
    this.write(label, 'ends', String(exitCode));
  }

  /** Kills a check that runs, as a crash would: it says nothing more. */
  kill(label: string): void {
    process.kill(Number(readFileSync(join(this.folder, `${label}.runs`), 'utf8')), 'SIGKILL');
    this.write(label, 'over', 'killed');
  }

  /** Ends whatever still runs, when the test is over. */
  endAll(): void {
    for (const label of this.running()) this.end(label);
  }

  private labelled(mark: 'runs' | 'over'): string[] {
    return readdirSync(this.folder)
      .filter((file) => file.endsWith(`.${mark}`))
      .map((file) => file.slice(0, -`.${mark}`.length))
      .sort();
  }

  private write(label: string, mark: 'ends' | 'over', text: string): void {
    writeFileSync(join(this.folder, `${label}.${mark}`), text);
  }
}
