import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Place, TempProject } from '@t-flow/testing/project/temp-project';

/** The other folders of the human's in which a scenario types a command. Nothing is on the board yet. */
export class Places {
  private madeLedger: Promise<TempProject> | null = null;
  private madeEmpty: Promise<TempProject> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** `quietloop/ledger`, another repository, as it lies on the disk. */
  ledger(): Promise<TempProject> {
    this.madeLedger ??= this.world.repository().then(({ project }) => project.another('ledger'));
    return this.madeLedger;
  }

  /** `quietloop/empty`, a repository that was only just made: it has no commit. */
  empty(): Promise<TempProject> {
    this.madeEmpty ??= this.world.repository().then(async ({ project }) => {
      const empty = await project.another('empty');
      await empty.git('update-ref', '-d', 'refs/heads/main');
      return empty;
    });
    return this.madeEmpty;
  }

  /** A folder that is in no repository. */
  async noRepository(): Promise<Place> {
    return (await this.world.repository()).project.folderOfNoRepository();
  }
}
