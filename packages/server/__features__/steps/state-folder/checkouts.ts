import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { Commands } from '../starting/commands.js';

/** The other folders that hold the repository of the scenario. Each is made when it is first spoken of. */
export class Checkouts {
  private madeBeside: Promise<TempProject> | null = null;
  private madeClone: Promise<TempProject> | null = null;
  private typedIn: TempProject | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Another worktree of the same repository, which has the same git folder. */
  beside(): Promise<TempProject> {
    this.madeBeside ??= this.world
      .repository()
      .then(({ project }) => project.checkOutBeside('beside'));
    return this.madeBeside;
  }

  /** What was committed until it is first spoken of, in a repository of its own. */
  clone(): Promise<TempProject> {
    this.madeClone ??= this.world.repository().then(({ project }) => project.clone());
    return this.madeClone;
  }

  /** Types a command there. What comes of it is asked of the `Commands`. */
  async type(line: string, checkout: TempProject): Promise<void> {
    this.typedIn = checkout;
    await this.world.its(Commands).type(line, checkout);
  }

  /** The folder that the last command was typed in. */
  get last(): TempProject {
    if (this.typedIn === null) throw new Error('No step before this one typed a command here.');
    return this.typedIn;
  }
}
