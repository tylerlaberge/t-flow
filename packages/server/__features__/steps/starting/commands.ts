import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Place } from '@t-flow/testing/project/temp-project';
import { type StartResult, TFlowCli } from '@t-flow/testing/server/t-flow-server';

/**
 * The commands that the human types in a scenario, and what came of the last one. A `t-flow start` that
 * becomes a server listens on any free port, and is stopped as soon as it listens.
 */
export class Commands {
  private ended: StartResult | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Types a line like `t-flow status`: in the repository, unless another place is named. */
  async type(line: string, place?: Place): Promise<void> {
    const [program, command = '', ...options] = line.split(' ');
    if (program !== 't-flow') throw new Error(`"${line}" is no command of T-Flow.`);
    const cli = place ? new TFlowCli(place) : (await this.world.repository()).cli;
    this.ended =
      command === 'start'
        ? await cli.start(...options)
        : { ...(await cli.run(...[command, ...options].filter(Boolean))), serves: false };
  }

  get last(): StartResult {
    if (this.ended === null) throw new Error('No step before this one typed a command.');
    return this.ended;
  }
}
