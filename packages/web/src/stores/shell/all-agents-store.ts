import type { Work, WorkState } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import type { RepositoriesStore } from '../repositories/repositories-store';
import type { WorksStore } from '../works/works-store';

/** The work an agent is on, or that would get one as soon as one is free. */
const CAN_BE_PAUSED: readonly WorkState[] = ['working', 'asking', 'queued'];

const pieces = (count: number) => (count === 1 ? '1 piece of work' : `${count} pieces of work`);

interface AllAgentsStores {
  works: Pick<WorksStore, 'all'>;
  link: Pick<LinkStore, 'canAct'>;
  repositories: Pick<RepositoriesStore, 'holdOn'>;
}

/**
 * The controls over all agents at once, in every repository: pause everything that can be, resume
 * everything paused. Work on hold is left as it is.
 */
export class AllAgentsStore {
  /** True from the press until the server has done it. */
  private isActing = false;

  constructor(
    private readonly api: Pick<TFlowApi, 'pauseAll' | 'resumeAll'>,
    private readonly stores: AllAgentsStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get canAct(): boolean {
    return this.stores.link.canAct && !this.isActing;
  }

  /** What Pause all would do, in a sentence. `null`: there is nothing to pause. */
  get pauses(): string | null {
    const count = this.countIn(CAN_BE_PAUSED);
    if (count === 0) return null;
    return count === 1
      ? `Pauses ${pieces(count)}: its agent stops where it is, and goes on when you resume it.`
      : `Pauses ${pieces(count)}: their agents stop where they are, and go on when you resume them.`;
  }

  /** What Resume all would do, in a sentence. `null`: nothing is paused. */
  get resumes(): string | null {
    const count = this.countIn(['paused']);
    return count === 0 ? null : `Resumes ${pieces(count)}.`;
  }

  async pause(): Promise<void> {
    await this.act(() => this.api.pauseAll());
  }

  async resume(): Promise<void> {
    await this.act(() => this.api.resumeAll());
  }

  private countIn(states: readonly WorkState[]): number {
    const { works, repositories } = this.stores;
    const isIn = (work: Work) =>
      states.includes(work.state) && repositories.holdOn(work.repository) === null;
    return works.all.filter(isIn).length;
  }

  /** The stream then says what became of each piece of work. */
  private async act(deed: () => Promise<void>): Promise<void> {
    if (!this.canAct) return;
    this.acting(true);
    try {
      await deed();
    } catch {
      // The server refused, or is out of reach: the board keeps showing what is true.
    } finally {
      this.acting(false);
    }
  }

  private acting(isActing: boolean): void {
    this.isActing = isActing;
  }
}
