import type { WorkState } from '@t-flow/contract';
import type { Moves } from '../moves/moves.js';
import type { Workplaces } from '../repositories/workplaces.js';
import { CAN_BE_PAUSED } from '../work/agent-run.js';
import type { Work } from '../work/work.js';
import type { WorkRecord } from '../work/work-record.js';

/**
 * The human's controls over the agent of a piece of work: pause it and resume it, interrupt
 * what it is doing, retry it after a failure, start it now though the limit is reached. And over
 * all of them: pause and resume whatever can be.
 */
export class AgentControls {
  constructor(
    private readonly moves: Moves,
    private readonly workplaces: Pick<Workplaces, 'toTryAgain'>,
  ) {}

  pause(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.pause());
  }

  resume(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.resume());
  }

  /**
   * Pauses every agent, and the work that waits for one: in one move, so that no queued work
   * starts in a place that another gave up. Gives the work that was paused, oldest first.
   */
  pauseAll(): Promise<WorkRecord[]> {
    return this.withAll(CAN_BE_PAUSED, (work) => work.pause());
  }

  /** Resumes everything that is paused. The oldest get the places there are, and the rest queue. */
  resumeAll(): Promise<WorkRecord[]> {
    return this.withAll(['paused'], (work) => work.resume());
  }

  interrupt(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.interrupt());
  }

  /** The worktree of the work is made anew first, when it is gone and there is a branch to make it from. */
  async retry(id: string): Promise<WorkRecord> {
    const workplace = await this.workplaces.toTryAgain(id);
    return this.with(id, (work) => work.retry(workplace));
  }

  startNow(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.startNow());
  }

  private withAll(states: readonly WorkState[], act: (work: Work) => void): Promise<WorkRecord[]> {
    return this.moves.make((move) => {
      const all = move.workIn(states);
      for (const work of all) act(work);
      return all.map((work) => work.record);
    });
  }

  private with(id: string, act: (work: Work) => void): Promise<WorkRecord> {
    return this.moves.make((move) => {
      const work = move.work(id);
      act(work);
      return work.record;
    });
  }
}
