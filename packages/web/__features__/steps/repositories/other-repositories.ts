import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { WorkDriver } from '@t-flow/testing/flow/work-driver';
import { RecordedBoard } from '@t-flow/testing/project/recorded-board';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { TFlowCli } from '@t-flow/testing/server/t-flow-server';

/** The repositories of a scenario besides quietloop/switchyard, each on the board by now or not. */
export class OtherRepositories {
  private readonly made = new Map<string, TempProject>();

  constructor(private readonly world: TFlowWorld) {}

  /** Makes it beside quietloop/switchyard, and tells T-Flow nothing of it. */
  async make(folder: string): Promise<TempProject> {
    const { project } = await this.world.repository();
    const made = await project.another(folder);
    this.made.set(folder, made);
    return made;
  }

  /** On the board, where T-Flow still asks whether the human trusts it. */
  async putOnTheBoard(folder: string): Promise<void> {
    await new TFlowCli(await this.make(folder)).start('--no-open');
  }

  /** On the board as well, with the work that it had when each repository kept a board of its own. */
  async ledgerOfAnEarlierVersion(): Promise<void> {
    await this.world.tFlow();
    const ledger = await this.make('ledger');
    await (await RecordedBoard.read('ledger')).leaveIn(ledger, { trust: 'never-asked' });
    await new TFlowCli(ledger).start('--no-open');
  }

  /** What adds work to quietloop/ledger, which the human trusts. */
  async worksOfLedger(): Promise<WorkDriver> {
    return (await this.world.its(Ledger).onTheBoard()).works;
  }

  /** Any repository of the scenario, by its folder. */
  async of(folder: string): Promise<TempProject> {
    const { project } = await this.world.repository();
    if (folder === project.id) return project;
    const made = this.made.get(folder);
    if (made) return made;
    if (folder !== 'ledger') throw new Error(`No step before this one makes "${folder}".`);
    return (await this.world.its(Ledger).notTrustedYet()).project;
  }
}
