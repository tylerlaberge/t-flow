import type {
  Entry,
  QueuedMessage,
  ServerEvent,
  Session,
  SessionChange,
  Work,
  WorkState,
} from '@t-flow/contract';
import { makeAutoObservable, observable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';
import type { WorkReading } from '../works/work-reading';
import { MarkerWriter } from './marker-line';
import { type SessionStatus, statusOf, type TailLine, tailOf } from './session-words';
import { type TodoList, todoListOf } from './todo-list';
import { Transcript, type TranscriptItem } from './transcript';

/** The button that has an agent read its queued messages now. */
export interface SendingNow {
  label: string;
  /** What it does, for whoever points at it. */
  inWords: string;
}

const SENDS: SendingNow = { label: 'Send now', inWords: 'Have it read every message that waits.' };
const STOPS_AND_SENDS: SendingNow = {
  label: 'Stop and send now',
  inWords:
    'Stop what it is doing now, its subagents too. It goes on with every message that waits.',
};

/** The states in which there is an agent to read a message now. In any other it is set going first. */
const AT_WORK: readonly WorkState[] = ['working', 'waiting', 'asking'];

/**
 * The session of one piece of work: its transcript as it is written, the messages its agent
 * has not read yet, which lines are open, and whether the view follows the newest line.
 */
export class SessionStore {
  /** Messages the agent has not read yet. */
  queued: QueuedMessage[] = [];
  /** True while the transcript scrolls by itself to keep its newest line in view. */
  following = true;
  /** Rises each time the human asks to follow again, which takes the view to the newest line. */
  followCalls = 0;
  private readonly entries = observable.map<string, Entry>([], { deep: false });
  private readonly open = observable.set<string>();
  private readonly unfolded = observable.set<string>();
  private readonly copy: LiveCopy<Session, SessionChange>;
  private stops: (() => void)[] = [];

  constructor(
    private readonly workId: string,
    private readonly api: Pick<TFlowApi, 'session' | 'takeBack' | 'sendNow'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'hear'>,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({
      load: () => api.session(workId),
      take: this.take,
      apply: this.apply,
    });
  }

  mount(): void {
    this.stops = [this.link.whenLinked(() => void this.copy.refresh()), this.link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  // The transcript

  /** Every entry, in the order it was written. */
  get lines(): Entry[] {
    return [...this.entries.values()].sort((one, other) => one.seq - other.seq);
  }

  get transcript(): TranscriptItem[] {
    return new Transcript(this.lines).items.map((item) =>
      item.kind === 'calls' ? { ...item, folds: item.folds && !this.unfolded.has(item.id) } : item,
    );
  }

  /** Changes whenever a line is written or rewritten: what a following view scrolls on. */
  get written(): string {
    return `${this.entries.size}:${this.lines.at(-1)?.seq ?? 0}:${this.queued.length}`;
  }

  /** Says the markers of this work in words. `null` until the work is known. */
  get markers(): MarkerWriter | null {
    return this.work ? new MarkerWriter(this.work) : null;
  }

  /** The work itself, which stays the same from one second to the next while its reading moves. */
  private get work(): Work | null {
    return this.read()?.work ?? null;
  }

  /** The newest marker of a failure, which is the one that can be retried from. */
  get lastFailure(): string | null {
    const failures = this.lines.filter(
      (entry) => entry.kind === 'marker' && entry.marker === 'failed',
    );
    return failures.at(-1)?.id ?? null;
  }

  /** Where a step of the current cycle began in the log, as an address to jump to. */
  anchorOf = (stageName: string, stepName: string): string | null => {
    const cycle = this.work?.cycle;
    const began = this.lines.find(
      (entry) =>
        entry.kind === 'marker' &&
        entry.marker === 'step-started' &&
        entry.cycle === cycle &&
        entry.stage === stageName &&
        entry.step === stepName,
    );
    return began ? `#${this.anchorId(began.id)}` : null;
  };

  /** The id the element of an entry carries, so the address can name it. */
  anchorId(entryId: string): string {
    return `entry-${entryId}`;
  }

  // What is open

  isOpen(id: string): boolean {
    return this.open.has(id);
  }

  toggle(id: string): void {
    if (!this.open.delete(id)) this.open.add(id);
  }

  /** Opens a folded run of calls. */
  unfold(runId: string): void {
    this.unfolded.add(runId);
  }

  /** Shuts every call, thought and record that is open, and folds every long run again. */
  foldAll(): void {
    this.open.clear();
    this.unfolded.clear();
  }

  // Following

  /** Following is offered while the agent has the work: at a gate and at the end the log holds still. */
  get offersFollow(): boolean {
    const state = this.work?.state;
    return state !== 'waiting' && state !== 'done';
  }

  follow(): void {
    this.following = true;
    this.followCalls += 1;
  }

  /** Told by the view as the human scrolls: following stops away from the newest line. */
  scrolled(atNewest: boolean): void {
    this.following = atNewest;
  }

  // Around the transcript

  get status(): SessionStatus | null {
    const reading = this.read();
    return reading ? statusOf(reading) : null;
  }

  get tail(): TailLine | null {
    const reading = this.read();
    return reading ? tailOf(reading) : null;
  }

  /** The agent's newest todo list. `null` until it writes one, and once the work is done. */
  get todos(): TodoList | null {
    return this.work?.state === 'done' ? null : todoListOf(this.lines);
  }

  /** When a queued message will be read. */
  get queuedGoesIn(): string {
    return this.isInACall ? 'goes in after this tool call' : 'goes in when the agent next reads';
  }

  /**
   * The button that has the agent read the queued messages now, and what it says of itself. `null`: no agent
   * is at work to read them.
   */
  get sendingNow(): SendingNow | null {
    const state = this.work?.state;
    if (state === undefined || !AT_WORK.includes(state)) return null;
    return this.isInACall ? STOPS_AND_SENDS : SENDS;
  }

  /** Whether the agent is in the middle of a call of its own. One of a subagent in the background is not. */
  private get isInACall(): boolean {
    return this.lines.some(
      (entry) => entry.kind === 'tool' && entry.state === 'running' && entry.parent === null,
    );
  }

  /** Every message that waits goes in with it. */
  async sendNow(message: QueuedMessage): Promise<void> {
    try {
      await this.api.sendNow(this.workId, message.id);
    } catch {
      // The agent read it first, or is at work no more: the stream shows which.
    }
  }

  async takeBack(message: QueuedMessage): Promise<void> {
    try {
      await this.api.takeBack(this.workId, message.id);
    } catch {
      // The agent read it first: the stream moves it into the transcript.
    }
  }

  private heard = (event: ServerEvent): void => {
    if (event.type === 'session' && event.data.work === this.workId) this.copy.hear(event.data);
  };

  private take = (session: Session): void => {
    this.entries.replace(session.entries.map((entry) => [entry.id, entry]));
    this.queued = session.queued;
  };

  private apply = (change: SessionChange): void => {
    if ('entry' in change) this.entries.set(change.entry.id, change.entry);
    else this.queued = change.queued;
  };
}
