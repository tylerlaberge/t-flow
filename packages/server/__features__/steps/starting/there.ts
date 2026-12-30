import { Elsewhere } from '@t-flow/testing/features/elsewhere';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Place } from '@t-flow/testing/project/temp-project';
import type { RunningServer } from '@t-flow/testing/server/other-servers';

/** T-Flow as it runs in another place than the repository of the scenario: what "there" is. */
export class There {
  private started: RunningServer | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Starts it there. Nothing in that place is trusted by that. */
  async startIn(place: Place): Promise<void> {
    this.started = await this.world.its(Elsewhere).startIn(place);
  }

  get tFlow(): RunningServer {
    if (this.started === null) throw new Error('No step before this one starts T-Flow elsewhere.');
    return this.started;
  }
}
