import type { IssuePreview } from '@t-flow/contract';
import type { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { GitHubCli, Issue } from './github-cli.js';
import { IssueReference } from './issue-reference.js';

/** The issues the work of a repository can start from, read from GitHub by number or by link. */
export class Issues {
  constructor(
    private readonly github: GitHubCli,
    private readonly repository: Pick<Repository, 'root' | 'name'>,
    private readonly worktrees: WorktreeKeeper,
  ) {}

  read(reference: string | number): Promise<Issue> {
    return this.github.issue(IssueReference.parse(reference), this.repository);
  }

  /** An issue, with the branch that work added from it would get. */
  async preview(reference: string | number): Promise<IssuePreview> {
    const issue = await this.read(reference);
    return { ...issue, branch: await this.worktrees.branchFor(issue.title, issue.number) };
  }
}
