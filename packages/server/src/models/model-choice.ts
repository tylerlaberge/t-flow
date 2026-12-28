import type { WorkModel } from '@t-flow/contract';
import type { WorkRecord } from '../work/work-record.js';

/** What of a piece of work decides its model. */
type Choosing = Pick<WorkRecord, 'modelPicked' | 'flow'>;

/**
 * Which model the agent of a piece of work is started with. The nearest to the work wins: the one
 * picked for it, then its flow's, then the settings'. With none named, Claude Code picks.
 */
export class ModelChoice {
  constructor(
    /** The model the settings name for every agent. `null`: they name none. */
    private readonly ofSettings: string | null,
  ) {}

  of({ modelPicked, flow }: Choosing): Pick<WorkModel, 'asked' | 'askedBy'> {
    if (modelPicked !== null) return { asked: modelPicked, askedBy: 'you' };
    if (flow.model !== null) return { asked: flow.model, askedBy: 'flow' };
    if (this.ofSettings !== null) return { asked: this.ofSettings, askedBy: 'settings' };
    return { asked: null, askedBy: null };
  }
}
