import type { Place } from '../project/temp-project.js';
import { OtherServers, type RunningServer } from '../server/other-servers.js';
import type { StartOptions } from '../server/t-flow-server.js';
import type { TFlowWorld } from './t-flow-world.js';

/** The servers that a scenario starts from other places than its repository. They stop when it ends. */
export class Elsewhere {
  private readonly servers = new OtherServers();
  private isClosed: Promise<void> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Starts T-Flow there. It does not trust the repository there, unless told to. */
  async startIn(place: Place, options: Partial<StartOptions> = {}): Promise<RunningServer> {
    this.isClosed ??= this.world.closing.add(() => this.servers.shutDown());
    await this.isClosed;
    return this.servers.startIn(place, options);
  }
}
