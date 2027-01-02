import {
  MOST_ERRORS,
  type ServerError,
  type ServerErrors,
  type ServerEvent,
} from '@t-flow/contract';
import { makeAutoObservable, observable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clipboard } from '../../services/browser/clipboard';
import type { SessionMemory } from '../../services/browser/session-memory';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';
import type { ProjectStore } from '../project/project-store';
import { dayBefore, timeOf, timeOfDay } from '../time/spans';
import type { TimeStore } from '../time/time-store';
import type { WorksStore } from '../works/works-store';
import { ErrorReading } from './error-reading';

/** The newest error that the human has seen in this tab, by its id. */
const SEEN = 't-flow.errors-seen';

interface ErrorsStores {
  link: Pick<LinkStore, 'whenLinked' | 'hear'>;
  project: Pick<ProjectStore, 'project'>;
  works: Pick<WorksStore, 'find' | 'loaded'>;
  time: Pick<TimeStore, 'today'>;
}

/**
 * What went wrong in T-Flow since it was started: how many errors for the status bar, which is loud until the
 * human has looked, and the list that it opens. Much of it is the answer to nothing that they asked for.
 */
export class ErrorsStore {
  isOpen = false;
  /** The newest first. */
  private errors: ServerError[] = [];
  /** How many older ones are not kept any more. */
  private dropped = 0;
  private seen: string | null;
  /** The errors whose details are in view, by id. */
  private readonly unfolded = observable.set<string>();
  private readonly copyOfAll: LiveCopy<ServerErrors, ServerError>;
  private stops: (() => void)[] = [];

  constructor(
    api: Pick<TFlowApi, 'errors'>,
    private readonly memory: Pick<SessionMemory, 'recall' | 'remember'>,
    private readonly clipboard: Pick<Clipboard, 'copy'>,
    private readonly stores: ErrorsStores,
  ) {
    this.seen = memory.recall(SEEN);
    makeAutoObservable(this, {}, { autoBind: true });
    this.copyOfAll = new LiveCopy({ load: () => api.errors(), take: this.take, apply: this.add });
  }

  mount(): void {
    const { link } = this.stores;
    this.stops = [link.whenLinked(() => void this.copyOfAll.refresh()), link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  // The status bar

  /** `2 errors`: all that there were, those that are not kept any more with them. `null`: none. */
  get count(): string | null {
    const count = this.errors.length + this.dropped;
    if (count === 0) return null;
    return count === 1 ? '1 error' : `${count} errors`;
  }

  /** True while there is one that the human has not seen. */
  get isNews(): boolean {
    const [newest] = this.errors;
    return newest !== undefined && newest.id !== this.seen;
  }

  // The list

  open(): void {
    this.isOpen = true;
    this.see();
  }

  close(): void {
    this.isOpen = false;
    this.unfolded.clear();
  }

  get all(): ErrorReading[] {
    const { works, time } = this.stores;
    return this.errors.map((error) => new ErrorReading(error, works, time.today));
  }

  /** Since when, and in which order. */
  get lede(): string {
    const startedAt = this.stores.project.project?.startedAt;
    if (startedAt === undefined) return 'What went wrong in T-Flow since it started, newest first.';
    const at = timeOf(startedAt);
    const day = dayBefore(at, this.stores.time.today);
    const since = `${timeOfDay(at)}${day === null ? '' : ` on ${day}`}`;
    return `What went wrong in T-Flow since it started at ${since}, newest first.`;
  }

  /** What the list does not have. `null`: it has everything. */
  get lacks(): string | null {
    if (this.dropped === 0) return null;
    return this.dropped === 1
      ? '1 older error is not kept any more.'
      : `${this.dropped} older errors are not kept any more.`;
  }

  isUnfolded(id: string): boolean {
    return this.unfolded.has(id);
  }

  toggle(id: string): void {
    if (!this.unfolded.delete(id)) this.unfolded.add(id);
  }

  /** Puts on the clipboard what whoever is to put it right needs: what went wrong, and all that is known of it. */
  copy(what: string, rest: string | null): void {
    const text = rest === null ? what : `${what}\n${rest}`;
    void this.clipboard.copy(text).catch(() => undefined);
  }

  // What the server tells

  private heard = (event: ServerEvent): void => {
    if (event.type === 'server-error') this.copyOfAll.hear(event.data);
  };

  private take = ({ errors, dropped }: ServerErrors): void => {
    this.errors = errors;
    this.dropped = dropped;
    if (this.isOpen) this.see();
  };

  /** One that was told of while the list was on its way may be in the list already. */
  private add = (error: ServerError): void => {
    if (this.errors.some(({ id }) => id === error.id)) return;
    const all = [error, ...this.errors];
    this.errors = all.slice(0, MOST_ERRORS);
    this.dropped += all.length - this.errors.length;
    if (this.isOpen) this.see();
  };

  private see(): void {
    const [newest] = this.errors;
    if (newest === undefined) return;
    this.seen = newest.id;
    this.memory.remember(SEEN, newest.id);
  }
}
