import type { ApiClient } from '../api/api-client.js';
import { WorkDriver } from '../flow/work-driver.js';
import type { TempProject } from '../project/temp-project.js';
import { TFlowCli } from '../server/t-flow-server.js';
import type { TFlowWorld } from './t-flow-world.js';

/** A second repository of the developer's, `ledger`, on the same board and trusted. */
export interface OnTheBoard {
  project: TempProject;
  cli: TFlowCli;
  /** The server's API, asked about that repository. */
  api: ApiClient;
  /** Adds work to that repository. */
  works: WorkDriver;
}

/** The second repository of a scenario, put on the board when a step first asks for it. */
export class Ledger {
  private opened: Promise<OnTheBoard> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  onTheBoard(): Promise<OnTheBoard> {
    this.opened ??= this.open();
    return this.opened;
  }

  private async open(): Promise<OnTheBoard> {
    const { project, api, agents } = await this.world.tFlow();
    const ledger = await project.another('ledger');
    const cli = new TFlowCli(ledger);
    await cli.start('--no-open');
    const itsApi = api.in(ledger.id);
    await itsApi.trust();
    return { project: ledger, cli, api: itsApi, works: new WorkDriver(itsApi, agents) };
  }
}
