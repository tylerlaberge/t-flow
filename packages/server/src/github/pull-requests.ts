import type { Link, PullRequest } from '@t-flow/contract';
import type { GitHubCli } from './github-cli.js';

const PULL_REQUEST = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/pull\/(\d+)/;

/** The pull request of a piece of work: the one its agent links when it hands a step over. */
export class PullRequests {
  constructor(private readonly github: GitHubCli) {}

  /** The first pull request among these links, as GitHub has it now. `null`: none is linked. */
  async linkedIn(links: readonly Link[]): Promise<PullRequest | null> {
    for (const { url } of links) {
      const number = PULL_REQUEST.exec(url)?.[1];
      if (!number) continue;
      // Without gh the link still names a pull request: it is taken as open.
      return (await this.github.pullRequest(url)) ?? { number: Number(number), url, state: 'open' };
    }
    return null;
  }
}
