import { PuppetAgents } from '../agent/puppet-agent.js';
import { ApiClient } from '../api/api-client.js';
import { WorkDriver } from '../flow/work-driver.js';
import type { Place } from '../project/temp-project.js';
import { type StartOptions, TFlowServer } from './t-flow-server.js';

/** A server that runs, with everything a test asks it and tells it through. */
export class RunningServer {
  readonly api: ApiClient;
  readonly agents: PuppetAgents;
  readonly works: WorkDriver;

  constructor(readonly server: TFlowServer) {
    this.api = new ApiClient(server);
    this.agents = new PuppetAgents(this.api);
    this.works = new WorkDriver(this.api, this.agents);
  }
}

/**
 * The servers a test starts from other places than its project: another repository, another checkout,
 * a folder of no repository. Each is stopped when the test ends, however it ends.
 */
export class OtherServers {
  private readonly started: TFlowServer[] = [];
  private areShutDown = false;

  /** Starts T-Flow in this place. It does not trust the repository there, unless told to. */
  async startIn(place: Place, options: Partial<StartOptions> = {}): Promise<RunningServer> {
    if (this.areShutDown) throw new Error('The test is over, so no other server starts.');
    const server = new TFlowServer(place, { trusts: false, ...options });
    this.started.push(server);
    await server.start();
    return new RunningServer(server);
  }

  async shutDown(): Promise<void> {
    this.areShutDown = true;
    await Promise.all(this.started.map((server) => server.shutDown()));
  }
}
