import type { Entry, EntryOf, Marker, Question } from '@t-flow/contract';
import type { Todo, ToolCallFinished, ToolCallStarted } from '../agents/agent-runtime.js';
import { Refusal } from '../errors/refusal.js';
import type { News } from '../moves/news.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import { Whereabouts } from '../work/whereabouts.js';
import type { WorkRecord } from '../work/work-record.js';
import type { EntryRepository, EntryTags } from './entry.repository.js';
import type { EntryBody } from './entry.schema.js';
import { type MessageRead, Transcript } from './transcript.js';

/**
 * The transcript of one piece of work, kept in the database a line at a time: each line is
 * saved as it is written, and the app is told of it once the move it belongs to is saved.
 */
export class StoredTranscript extends Transcript {
  constructor(
    private readonly work: WorkRecord,
    private readonly entries: EntryRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly news: News,
  ) {
    super();
  }

  marker(marker: Marker, note: string | null = null, handoff: string | null = null): void {
    this.write({ kind: 'marker', marker, note }, { handoff });
  }

  instruction(text: string): void {
    this.write({ kind: 'instruction', text });
  }

  /** The line of a message has the message's own id: one thing, queued and then read. */
  message(message: MessageRead): void {
    this.write(
      { kind: 'message', text: message.text, attachments: message.attachments },
      {},
      message.id,
    );
  }

  text(text: string): void {
    this.write({ kind: 'text', text });
  }

  thinking(seconds: number, text: string | null): void {
    this.write({ kind: 'thinking', seconds, text });
  }

  todos(items: Todo[]): void {
    this.write({ kind: 'todos', items });
  }

  toolStarted(call: ToolCallStarted): void {
    const parent =
      call.parent === null ? undefined : this.entries.ofCall(this.work.id, call.parent);
    this.write(
      {
        kind: 'tool',
        tool: call.tool,
        title: call.title,
        state: 'running',
        result: null,
        output: null,
        diff: null,
        parent: parent?.id ?? null,
      },
      { call: call.call },
    );
  }

  /** A call that was cut off meanwhile stays cut off: its end came too late to count. */
  toolFinished(call: ToolCallFinished): void {
    const running = this.startedAs(call.call);
    if (running.state !== 'running') return;
    this.rewrite({
      ...running,
      state: call.failed ? 'failed' : 'done',
      result: call.result,
      output: call.output,
      diff: call.diff,
    });
  }

  toolCutOff(call: string): void {
    const running = this.startedAs(call);
    if (running.state === 'running') this.rewrite({ ...running, state: 'interrupted' });
  }

  handoff(id: string, title: string): void {
    this.write({ kind: 'handoff', handoff: id, title }, { handoff: id });
  }

  question(question: Question): string {
    return this.write({ kind: 'question', question, answer: null }).id;
  }

  answered(entry: string, answer: string): void {
    const asked = this.entries.find(this.work.id, entry);
    if (asked?.kind === 'question') this.rewrite({ ...asked, answer });
  }

  interruptRunningTools(): void {
    this.interrupt(this.entries.runningTools(this.work.id));
  }

  interruptOwnTools(): void {
    this.interrupt(this.ownRunningTools);
  }

  runningTool(): string | null {
    const call = this.ownRunningTools.at(-1);
    return call ? `${call.tool} ${call.title}` : null;
  }

  /** Those that no subagent made. */
  private get ownRunningTools(): EntryOf<'tool'>[] {
    return this.entries.runningTools(this.work.id).filter(({ parent }) => parent === null);
  }

  /** The line of the call that the runtime knows by this id. */
  private startedAs(call: string): EntryOf<'tool'> {
    const line = this.entries.ofCall(this.work.id, call);
    if (!line) throw new Refusal('not_found', `No tool call "${call}" was started.`);
    return line;
  }

  private interrupt(calls: readonly EntryOf<'tool'>[]): void {
    for (const call of calls) this.rewrite({ ...call, state: 'interrupted' });
  }

  private write(body: EntryBody, tags: EntryTags = {}, id = this.ids.next()): Entry {
    const { cycle, stage, step } = new Whereabouts(this.work);
    const stamp = { id, at: this.clock.timestamp(), cycle, stage, step };
    const entry = this.entries.append(this.work.id, { ...stamp, ...body }, tags);
    this.news.wrote(this.work.id, entry);
    return entry;
  }

  private rewrite(entry: Entry): void {
    this.entries.rewrite(entry);
    this.news.wrote(this.work.id, entry);
  }
}
