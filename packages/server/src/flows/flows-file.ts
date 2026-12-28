import { type FSWatcher, readFileSync, watch } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import type { Flow, Flows, FlowsProblem } from '@t-flow/contract';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import { DEFAULT_FLOWS } from './default-flows.js';
import type { FlowsReader, FlowsReading } from './flows-reader.js';

/** How long the file must be still before it is read: an editor's save is several writes. */
const SETTLE_MS = 25;
/** How often the file is looked at whatever the watcher says: a watcher can miss a save. */
const LOOK_AGAIN_MS = 1_000;

const AlreadyThere = z.object({ code: z.literal('EEXIST') });

/**
 * `.t-flow/flows.yaml`, the flows a repository configures. The file is read again whenever it
 * changes. One that is not valid changes nothing: the last valid flows stay, with the problem
 * told beside them.
 */
export class FlowsFile {
  private flows: Flow[] = [];
  private problem: FlowsProblem | null = null;
  private lastText: string | null = null;
  private onChange: ((flows: Flows) => void) | undefined;
  private watcher: FSWatcher | undefined;
  private settling: NodeJS.Timeout | undefined;
  private lookingAgain: NodeJS.Timeout | undefined;

  constructor(
    /** Where the file is on disk. */
    private readonly path: string,
    /** The file as the developer knows it: `.t-flow/flows.yaml`. */
    private readonly name: string,
    private readonly reader: FlowsReader,
  ) {}

  /** Writes the default flows when the repository has none yet. Says whether it wrote them. */
  async writeDefaultIfMissing(): Promise<boolean> {
    try {
      // Only ever a new file: a link in its place is not followed, wherever it leads.
      await writeFile(this.path, DEFAULT_FLOWS, { flag: 'wx' });
      return true;
    } catch (error) {
      if (AlreadyThere.safeParse(error).success) return false;
      throw error;
    }
  }

  /** The first reading. T-Flow does not start on flows it cannot run. */
  load(): void {
    this.readAgain();
    if (!this.problem) return;
    const issues = this.problem.issues.map((issue) => `  ${issue}`);
    throw new CannotStart([this.problem.message, ...issues].join('\n'));
  }

  /** The flows as they stand now, and what is wrong with the file, if anything is. */
  current(): Flows {
    this.readAgain();
    return this.reading();
  }

  /** The flow with this id, or the default flow when none is named. */
  pick(id: string | undefined): Flow {
    const { flows } = this.current();
    const flow = flows.find((candidate) =>
      id === undefined ? candidate.default : candidate.id === id,
    );
    if (!flow) throw new Refusal('unknown_flow', `No flow "${id}" is configured in ${this.name}.`);
    return flow;
  }

  /** Follows the file as the developer edits it, and tells `onChange` each new reading. */
  follow(onChange: (flows: Flows) => void): void {
    this.onChange = onChange;
    // The folder is watched, not the file: an editor saves by putting a new file in its place.
    this.watcher = watch(dirname(this.path), (_event, changed) => {
      if (changed !== null && changed !== basename(this.path)) return;
      clearTimeout(this.settling);
      this.settling = setTimeout(() => this.readAgain(), SETTLE_MS);
    });
    this.lookingAgain = setInterval(() => this.readAgain(), LOOK_AGAIN_MS);
    this.lookingAgain.unref();
  }

  close(): void {
    this.watcher?.close();
    clearTimeout(this.settling);
    clearInterval(this.lookingAgain);
  }

  private reading(): Flows {
    return { file: this.name, flows: this.flows, problem: this.problem };
  }

  /** Reads the file if its text changed since the last reading, and tells whoever follows it. */
  private readAgain(): void {
    const text = this.text();
    if (text === this.lastText) return;
    this.lastText = text;
    const reading: FlowsReading =
      text === null
        ? { valid: false, problem: { message: `${this.name} is missing.`, issues: [] } }
        : this.reader.read(text);
    if (reading.valid) this.flows = reading.flows;
    this.problem = reading.valid ? null : reading.problem;
    this.onChange?.(this.reading());
  }

  private text(): string | null {
    try {
      return readFileSync(this.path, 'utf8');
    } catch {
      return null;
    }
  }
}
