import type { IssuePreview, PullRequest } from '@t-flow/contract';
import type { z } from 'zod';
import { Refusal } from '../errors/refusal.js';
import type { Commands } from '../system/commands.js';
import type { Repository } from '../workspace/repository.js';
import { IssueOutput, PullRequestOutput } from './gh-output.js';
import type { IssueReference } from './issue-reference.js';

/** Whether the GitHub CLI is there, and signed in. */
export type GitHubAccess = 'signed-in' | 'signed-out' | 'not-installed';

/** A GitHub issue as `gh` reads it. */
export type Issue = Omit<IssuePreview, 'branch'>;

/** The exit code `gh` ends with when nobody is signed in. */
const NOT_SIGNED_IN = 4;
/** How long GitHub gets, over the network, to give what is asked. */
const ANSWERS_WITHIN_MS = 60_000;
const REPOSITORY_OF_ISSUE = /github\.com\/([^/]+\/[^/]+)\/issues\//;
const NO_SUCH_ISSUE = /could not resolve to an issue|not found/i;

/** GitHub, read through the developer's own `gh`: T-Flow holds no token of its own. */
export class GitHubCli {
  constructor(
    private readonly commands: Commands,
    /** A folder to run `gh` in when what is asked is of no repository. */
    private readonly directory: string,
  ) {}

  async access(): Promise<GitHubAccess> {
    const status = await this.gh('auth', 'status');
    if (!status.ran) return 'not-installed';
    return status.exitCode === 0 ? 'signed-in' : 'signed-out';
  }

  /** An issue of a repository, or of the one that a link names. */
  async issue(
    reference: IssueReference,
    { root, name }: Pick<Repository, 'root' | 'name'>,
  ): Promise<Issue> {
    const repository = reference.repository ?? name;
    const fields = 'number,title,body,state,url,labels,comments';
    // `gh` reads the remote of the folder it runs in.
    const viewed = await this.ghIn(root, 'issue', 'view', reference.forGh, '--json', fields);
    if (!viewed.ran) throw this.notInstalled();
    if (viewed.exitCode === NOT_SIGNED_IN || /gh auth login/.test(viewed.stderr)) {
      throw this.signedOut();
    }
    if (viewed.exitCode !== 0) throw this.unreadable(reference, repository, viewed.stderr);
    const issue = this.printed(IssueOutput, viewed.stdout);
    if (!issue) {
      throw new Refusal('github_unavailable', 'gh printed an issue T-Flow could not read.');
    }
    return {
      repository: REPOSITORY_OF_ISSUE.exec(issue.url)?.[1] ?? repository,
      number: issue.number,
      title: issue.title,
      body: issue.body ?? '',
      url: issue.url,
      state: issue.state.toUpperCase() === 'OPEN' ? 'open' : 'closed',
      labels: issue.labels.map((label) => label.name),
      comments: issue.comments.length,
    };
  }

  /** The pull request at this address as GitHub has it now, or `null` when `gh` cannot say. */
  async pullRequest(url: string): Promise<PullRequest | null> {
    const viewed = await this.gh('pr', 'view', url, '--json', 'number,url,state,isDraft');
    if (!viewed.ran || viewed.exitCode !== 0) return null;
    const pullRequest = this.printed(PullRequestOutput, viewed.stdout);
    if (!pullRequest) return null;
    return {
      number: pullRequest.number,
      url: pullRequest.url,
      state: this.stateOf(pullRequest.state, pullRequest.isDraft),
    };
  }

  private gh(...args: string[]) {
    return this.ghIn(this.directory, ...args);
  }

  private ghIn(directory: string, ...args: string[]) {
    return this.commands.run('gh', args, { cwd: directory, within: ANSWERS_WITHIN_MS });
  }

  /** What `gh` printed, read as the JSON it should be. `null`: it is something else. */
  private printed<Output extends z.ZodType>(
    schema: Output,
    stdout: string,
  ): z.output<Output> | null {
    try {
      const read = schema.safeParse(JSON.parse(stdout));
      return read.success ? read.data : null;
    } catch {
      return null;
    }
  }

  private stateOf(state: 'OPEN' | 'MERGED' | 'CLOSED', isDraft: boolean): PullRequest['state'] {
    switch (state) {
      case 'OPEN':
        return isDraft ? 'draft' : 'open';
      case 'MERGED':
        return 'merged';
      case 'CLOSED':
        return 'closed';
      default: {
        const unknown: never = state;
        return unknown;
      }
    }
  }

  private unreadable(reference: IssueReference, repository: string, stderr: string): Refusal {
    if (NO_SUCH_ISSUE.test(stderr)) {
      return new Refusal('issue_not_found', `No issue #${reference.number} in ${repository}.`);
    }
    return new Refusal('github_unavailable', `gh could not read the issue: ${stderr.trim()}`);
  }

  private notInstalled(): Refusal {
    return new Refusal(
      'github_unavailable',
      'The GitHub CLI (gh) is not installed, so issues cannot be read. Install it from https://cli.github.com, or describe the work instead.',
    );
  }

  private signedOut(): Refusal {
    return new Refusal(
      'github_unavailable',
      'gh is not signed in to GitHub. Run gh auth login, then try again.',
    );
  }
}
