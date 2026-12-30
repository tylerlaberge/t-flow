import type { ApiClient } from '../api/api-client.js';
import { WorkDriver } from '../flow/work-driver.js';
import type { TempProject } from '../project/temp-project.js';
import { TFlowCli } from '../server/t-flow-server.js';
import type { TFlowWorld } from './t-flow-world.js';

/** A second repository of the developer's, `ledger`, on the same board. */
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
  private trusted: Promise<unknown> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** On the board and trusted. */
  async onTheBoard(): Promise<OnTheBoard> {
    const ledger = await this.notTrustedYet();
    this.trusted ??= ledger.api.trust();
    await this.trusted;
    return ledger;
  }

  /**
   * The human moves its folder, and opens T-Flow where it is now. It has the work that it had, and T-Flow asks
   * whether they trust it there.
   */
  async isMovedTo(folder: string): Promise<void> {
    const before = await this.onTheBoard();
    const project = await before.project.moveTo(folder);
    const cli = new TFlowCli(project);
    await cli.start('--no-open');
    this.opened = Promise.resolve({ ...before, project, cli });
    this.trusted = null;
  }

  /** On the board, where T-Flow still asks whether the human trusts it. */
  notTrustedYet(): Promise<OnTheBoard> {
    this.opened ??= this.open();
    return this.opened;
  }

  private async open(): Promise<OnTheBoard> {
    const { project, api, agents } = await this.world.tFlow();
    const ledger = await project.another('ledger');
    const cli = new TFlowCli(ledger);
    await cli.start('--no-open');
    const itsApi = api.in(ledger.id);
    return { project: ledger, cli, api: itsApi, works: new WorkDriver(itsApi, agents) };
  }
}
