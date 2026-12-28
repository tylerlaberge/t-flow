import type { Handoff, History } from '@t-flow/contract';
import { makeAutoObservable, reaction } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import type { WorkReading } from '../works/work-reading';
import { type HistoryLap, HistoryTeller } from './history-line';

/**
 * What a piece of work leaves behind: every handoff of every cycle, and the history of who did
 * what. Both are read again whenever the work moves.
 */
export class PastStore {
  /** Every handoff, newest first. */
  handoffs: Handoff[] = [];
  private history: History | null = null;
  private stops: (() => void)[] = [];

  constructor(
    private readonly workId: string,
    private readonly api: Pick<TFlowApi, 'handoffs' | 'history'>,
    private readonly link: Pick<LinkStore, 'whenLinked'>,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stops = [
      this.link.whenLinked(() => void this.load()),
      // The work moved: a step ended, a gate was decided, a cycle began.
      reaction(
        () => this.standsAt,
        () => void this.load(),
      ),
    ];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** Every cycle, newest first, told in words. */
  get laps(): HistoryLap[] {
    const reading = this.read();
    if (!reading || !this.history) return [];
    return new HistoryTeller(reading, this.handoffs).tell(this.history.cycles);
  }

  /** The newest handoff. `null`: the agent has handed nothing over yet. */
  get lastHandoff(): Handoff | null {
    return this.handoffs[0] ?? null;
  }

  findHandoff(id: string): Handoff | null {
    return this.handoffs.find((handoff) => handoff.id === id) ?? null;
  }

  private get standsAt(): string {
    const work = this.read()?.work;
    return work ? `${work.cycle}:${work.stage}:${work.step}:${work.state}` : '';
  }

  private async load(): Promise<void> {
    try {
      const [handoffs, history] = await Promise.all([
        this.api.handoffs(this.workId),
        this.api.history(this.workId),
      ]);
      this.take(handoffs, history);
    } catch {
      // The work is gone or the server out of reach: what was read stays on the page.
    }
  }

  private take(handoffs: Handoff[], history: History): void {
    this.handoffs = handoffs;
    this.history = history;
  }
}
