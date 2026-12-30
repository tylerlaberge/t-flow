import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { TFlowCli } from '@t-flow/testing/server/t-flow-server';

/** The repositories of a scenario by the folders they are in, on the board or not. */
export class RepositoryFolders {
  private readonly made = new Map<string, TempProject>();

  constructor(private readonly world: TFlowWorld) {}

  async of(folder: string): Promise<TempProject> {
    const made = this.made.get(folder);
    if (made) return made;
    if (folder === 'ledger') return (await this.world.its(Ledger).onTheBoard()).project;
    const { project } = await this.world.tFlow();
    if (folder !== project.id) throw new Error(`No step before this one makes "${folder}".`);
    return project;
  }

  /** Makes quietloop/ledger, and tells T-Flow nothing of it. */
  async makeLedger(): Promise<void> {
    const { project } = await this.world.tFlow();
    this.made.set('ledger', await project.another('ledger'));
  }

  async cloneSwitchyardTo(folder: string): Promise<void> {
    const { project, api } = await this.world.tFlow();
    await project.push();
    const clone = await project.cloneFromRemote(folder);
    await new TFlowCli(clone).start('--no-open');
    await api.in(clone.id).trust();
    this.made.set(folder, clone);
  }
}
