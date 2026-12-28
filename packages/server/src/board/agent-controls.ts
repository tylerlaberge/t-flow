import type { Moves } from '../moves/moves.js';
import type { Work } from '../work/work.js';
import type { WorkRecord } from '../work/work-record.js';

/**
 * The human's controls over the agent of a piece of work: pause it and resume it, interrupt
 * what it is doing, retry it after a failure, start it now though the limit is reached.
 */
export class AgentControls {
  constructor(private readonly moves: Moves) {}

  pause(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.pause());
  }

  resume(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.resume());
  }

  interrupt(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.interrupt());
  }

  retry(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.retry());
  }

  startNow(id: string): Promise<WorkRecord> {
    return this.with(id, (work) => work.startNow());
  }

  private with(id: string, act: (work: Work) => void): Promise<WorkRecord> {
    return this.moves.make((move) => {
      const work = move.work(id);
      act(work);
      return work.record;
    });
  }
}
