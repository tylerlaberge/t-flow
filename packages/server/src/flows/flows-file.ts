import {
  type FSWatcher,
  lstatSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  watch,
  writeFileSync,
} from 'node:fs';
import { basename, dirname } from 'node:path';
import type { Flow, Flows, FlowsProblem } from '@t-flow/contract';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import { freeId } from '../text/free-id.js';
import type { FlowsReader, FlowsReading } from './flows-reader.js';
import { FlowsText } from './flows-text.js';
import { LoneFlow } from './lone-flow.js';

/** How long the file must be still before it is read: an editor's save is several writes. */
const SETTLE_MS = 25;
/** How often the file is looked at whatever the watcher says: a watcher can miss a save. */
const LOOK_AGAIN_MS = 1_000;

/** What was found where the file belongs. With neither a text nor a failure, there is no file. */
interface Found {
  text: string | null;
  /** Why a file that is there cannot be read. */
  failure: string | null;
}

const NotThere = z.object({ code: z.literal('ENOENT') });

/**
 * `~/.t-flow/flows.yaml`, the flows a developer configures. The file is read again whenever it
 * changes. With no file there are no flows, which is how a developer starts. A file that is not
 * valid changes nothing: the last valid flows stay, with the problem told beside them.
 */
export class FlowsFile {
  private flows: Flow[] = [];
  private problem: FlowsProblem | null = null;
  private last: Found = { text: null, failure: null };
  private onChange: ((flows: Flows) => void) | undefined;
  private watcher: FSWatcher | undefined;
  private settling: NodeJS.Timeout | undefined;
  private lookingAgain: NodeJS.Timeout | undefined;

  constructor(
    /** Where the file is on disk. */
    private readonly path: string,
    /** The file as the developer knows it: `~/.t-flow/flows.yaml`. */
    private readonly name: string,
    private readonly reader: FlowsReader,
  ) {}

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
    if (flows.length === 0) {
      throw new Refusal('unknown_flow', 'There are no flows yet. Add a flow first.');
    }
    const flow = flows.find((candidate) =>
      id === undefined ? candidate.default : candidate.id === id,
    );
    if (!flow) throw new Refusal('unknown_flow', `No flow "${id}" is configured in ${this.name}.`);
    return flow;
  }

  /**
   * Puts a flow into the file, after those that are there, and gives it as the file now has it.
   * Nothing is written unless the file then reads as it did, with this one flow more.
   */
  add(flow: LoneFlow): Flow {
    const { flows, problem } = this.current();
    if (problem) {
      throw new Refusal(
        'flows_not_valid',
        `${problem.message} Put the file right, then add the flow.`,
        problem.issues,
      );
    }
    return this.put(flow.idAmong(flows), flow, flows);
  }

  /**
   * Adds the flows of another flows file, which one repository had for itself. One that is here
   * already, word for word, is left out. One whose id is another flow's here gets an id of its own,
   * and says in its name where it is from. Gives the names of those that were added, or `null` when
   * either of the two files is not valid, and nothing was.
   */
  takeIn(text: string, from: string): string[] | null {
    const theirs = LoneFlow.each(text);
    if (theirs === null || this.current().problem !== null) return null;
    const added: string[] = [];
    for (const flow of theirs) {
      const here = LoneFlow.each(this.last.text ?? '') ?? [];
      const renamed = flow.called(`${flow.name} (${from})`);
      if (here.some((one) => one.isSameAs(flow) || one.isSameAs(renamed))) continue;
      const ids = new Set(here.map(({ id }) => id));
      const toAdd = ids.has(flow.id) ? renamed : flow;
      this.put(freeId(flow.id, ids), toAdd, this.flows);
      added.push(toAdd.name);
    }
    return added;
  }

  private put(id: string, flow: LoneFlow, flows: readonly Flow[]): Flow {
    const text = new FlowsText(this.last.text).with(id, flow);
    const reading = this.reader.read(text);
    const added = reading.valid ? reading.flows.at(-1) : undefined;
    if (!reading.valid || added?.id !== id || reading.flows.length !== flows.length + 1) {
      throw new Refusal(
        'flows_not_valid',
        `The flow could not be put into ${this.name} as that is written. Add it by hand.`,
      );
    }
    this.replace(text);
    this.readAgain();
    return added;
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

  /** Reads the file if it changed since the last reading, and tells whoever follows it. */
  private readAgain(): void {
    const found = this.find();
    if (found.text === this.last.text && found.failure === this.last.failure) return;
    this.last = found;
    const reading = this.readingOf(found);
    if (reading.valid) this.flows = reading.flows;
    this.problem = reading.valid ? null : reading.problem;
    this.onChange?.(this.reading());
  }

  private readingOf({ text, failure }: Found): FlowsReading {
    if (failure !== null) {
      return {
        valid: false,
        problem: { message: `${this.name} cannot be read.`, issues: [failure] },
      };
    }
    return text === null ? { valid: true, flows: [] } : this.reader.read(text);
  }

  private find(): Found {
    try {
      return { text: readFileSync(this.path, 'utf8'), failure: null };
    } catch (error) {
      if (NotThere.safeParse(error).success) {
        const leadsNowhere = lstatSync(this.path, { throwIfNoEntry: false }) !== undefined;
        return { text: null, failure: leadsNowhere ? 'It is a link that leads nowhere.' : null };
      }
      return { text: null, failure: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * Puts this text in the file's place in one move, so that the developer's file is never half
   * written. A link that stands there is replaced, not followed. A new file is for them alone.
   */
  private replace(text: string): void {
    const written = `${this.path}.${process.pid}.new`;
    try {
      const mode = statSync(this.path, { throwIfNoEntry: false })?.mode ?? 0o600;
      writeFileSync(written, text, { flag: 'wx', mode });
      renameSync(written, this.path);
    } catch (error) {
      rmSync(written, { force: true });
      throw error;
    }
  }
}
