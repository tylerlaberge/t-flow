import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { Permit } from '../trust/trusted-runtime.js';
import type { Repositories } from './repositories.js';

/** Says whether Claude may be started, by how the repositories of the board stand at that moment. */
export class BoardPermit implements Permit {
  constructor(
    private readonly repositories: Repositories,
    private readonly works: Pick<WorkRepository, 'find'>,
  ) {}

  toWrite(): void {
    this.repositories.refuseWhileNoneIsTrusted();
  }

  async toWorkOn({ work: id, worktree }: { work: string; worktree: string }): Promise<void> {
    const work = this.works.find(id);
    if (!work) throw new Refusal('not_found', `There is no work "${id}".`);
    const repository = this.repositories.of(work);
    // What the board says of a worktree was written long ago, and something else may be there by now.
    const fate = await this.repositories.onceItAnswers(repository, () =>
      repository.tools.worktrees.fateOf(worktree),
    );
    if (fate === 'gone' || fate === 'cut-off') {
      throw new Refusal('repository_not_there', `Its worktree is gone: ${worktree}`);
    }
    if (fate === 'not-ours') {
      throw new Refusal(
        'repository_not_there',
        `What is at ${worktree} is no worktree of ${repository.record.name}, so no agent runs in it.`,
      );
    }
  }
}
