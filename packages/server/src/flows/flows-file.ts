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
import { type Flow, type Flows, type FlowsProblem, flowIsFor } from '@t-flow/contract';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import { freeId } from '../text/free-id.js';
import { namedInFlows } from './flows-document.js';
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

/** What became of a flow from the file of one repository. */
export type TakenIn =
  /** It was added, for that repository alone or for those that it named itself. */
  | { name: string; isForItAlone: boolean }
  /** It could not be added, and this is why. */
  | { name: string; why: string };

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

  /**
   * The flow with this id, for work in the repository of this name. With no id it is the one that work
   * there follows by itself: the default, or else the first that is for the repository.
   */
  pick(id: string | undefined, repository: string): Flow {
    const { flows } = this.current();
    if (flows.length === 0) {
      throw new Refusal('unknown_flow', 'There are no flows yet. Add a flow first.');
    }
    if (id === undefined) return this.followedIn(repository, flows);
    const flow = flows.find((candidate) => candidate.id === id);
    if (!flow) throw new Refusal('unknown_flow', `No flow "${id}" is configured in ${this.name}.`);
    if (flowIsFor(flow, repository)) return flow;
    const theirs = flow.repositories?.join(', ');
    throw new Refusal(
      'invalid_input',
      `"${flow.name}" is for ${theirs}, and not for ${repository}.`,
    );
  }

  private followedIn(repository: string, flows: readonly Flow[]): Flow {
    const theirs = flows.filter((flow) => flowIsFor(flow, repository));
    const flow = theirs.find((candidate) => candidate.default) ?? theirs[0];
    if (flow) return flow;
    throw new Refusal('unknown_flow', `No flow is for ${repository} yet. Add one first.`);
  }

  /**
   * What to tell whoever opens T-Flow in the repository of this name, where work has no flow to follow.
   * `null` for the name: they are in none. Nothing is told when there is one.
   */
  missingFor(repository: string | null): string[] {
    const { flows } = this.current();
    if (flows.length === 0) return ['No flows yet: add one on the Flows page of the app.'];
    if (repository === null || flows.some((flow) => flowIsFor(flow, repository))) return [];
    return ['No flow is for this repository yet: add one on the Flows page of the app.'];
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
    const added = this.put(flow.idAmong(flows), flow);
    if (added) return added;
    throw new Refusal(
      'flows_not_valid',
      `The flow could not be put into ${this.name} as that is written. Add it by hand.`,
    );
  }

  /**
   * Adds the flows of another flows file, which one repository had for itself. They were never meant for
   * any other, so each names that repository from now on, unless it named some already. One that is here
   * already, word for word, is left out, and is for whichever it was. One whose id is another flow's here
   * gets an id of its own, and says in its name where it is from. Gives what became of each that is not
   * here yet, or `null` when either of the two files is not valid, and nothing was added. No error comes
   * of it: a repository is not kept off the board by its flows.
   */
  takeIn(text: string, from: { name: string; folder: string }): TakenIn[] | null {
    const theirs = LoneFlow.each(text);
    if (theirs === null || this.current().problem !== null) return null;
    const taken: TakenIn[] = [];
    for (const flow of theirs) {
      const here = LoneFlow.each(this.last.text ?? '') ?? [];
      const own = flow.onlyFor(namedInFlows(from.name));
      const renamed = own.called(`${flow.name} (${from.folder})`);
      if (here.some((one) => [flow, own, renamed].some((same) => one.isSameAs(same)))) continue;
      const ids = new Set(here.map(({ id }) => id));
      const toAdd = ids.has(flow.id) ? renamed : own;
      const { name } = toAdd;
      try {
        const added = this.put(freeId(flow.id, ids), toAdd);
        if (added) taken.push({ name, isForItAlone: own !== flow });
        else
          taken.push({ name, why: `there is no place for it in ${this.name} as that is written` });
      } catch (error) {
        taken.push({ name, why: error instanceof Error ? error.message : String(error) });
      }
    }
    return taken;
  }

  /**
   * Writes a flow into the file, and gives it as the file then has it. `null`: the file would not read as
   * it did with this one flow more, and nothing was written.
   */
  private put(id: string, flow: LoneFlow): Flow | null {
    const text = new FlowsText(this.last.text).with(id, flow);
    const reading = this.reader.read(text);
    if (!reading.valid || reading.flows.length !== this.flows.length + 1) return null;
    const added = reading.flows.find((one) => one.id === id);
    if (!added) return null;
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
