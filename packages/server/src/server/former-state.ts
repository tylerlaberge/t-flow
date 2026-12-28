import { lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';
import { shellWord } from '../text/shell-word.js';
import type { Repository } from '../workspace/repository.js';
import type { StateFolder } from './state-folder.js';
import { TFlowFolder } from './t-flow-folder.js';

/**
 * A `.t-flow/state` folder in the checkout, where the first versions of T-Flow kept a repository's
 * board. That says which agents to run and on what, and this folder may have come with the repository,
 * so T-Flow never reads it. Only the developer can say that it is their own, by moving it to the git
 * folder, where nothing that is cloned can bring it. The next start then moves it on.
 */
export class FormerState {
  constructor(
    private readonly repository: Repository,
    private readonly folder: TFlowFolder,
    private readonly state: StateFolder,
    /** The folder T-Flow keeps the board in, as the developer knows it: `~/.t-flow`. */
    private readonly homeName: string,
  ) {}

  /**
   * Refuses to go on while such a folder may hold the only board the repository has. Where it is on
   * the board already, or T-Flow has left anything in its git folder, gives the line that says that
   * this one is not read. `null`: there is no such folder.
   */
  async check(isOnBoard: boolean): Promise<string | null> {
    if (!(await this.isThere())) return null;
    const name = this.folder.named('state');
    if (isOnBoard || (await this.state.exists())) {
      return `T-Flow does not read ${name}: it keeps its state in ${this.homeName}`;
    }
    const committed = await this.committedAs();
    throw new CannotStart(committed === null ? this.howToMove(name) : this.howToRemove(committed));
  }

  private async isThere(): Promise<boolean> {
    try {
      await lstat(this.folder.formerState);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * The name under which git tracks the folder, or something in it. `null`: git knows nothing of
   * it. On a disk that takes `STATE` for `state` a commit may write it in any case, and a whole
   * `.t-flow` may be a repository within this one.
   */
  private async committedAs(): Promise<string | null> {
    const listed = await this.repository.git.read(
      'ls-files',
      '-z',
      '--',
      `:(icase)${TFlowFolder.NAME}`,
    );
    const names = listed.split('\0').map((path) => path.split('/').slice(0, 2).join('/'));
    const former: string[] = [TFlowFolder.NAME, this.folder.named('state')];
    return names.find((name) => former.includes(name.toLowerCase())) ?? null;
  }

  private howToRemove(name: string): string {
    const { root } = this.repository;
    return [
      `T-Flow did not start: ${name} was committed with the repository.`,
      '',
      'State says which agents run and on what, so it does not belong in a commit.',
      'T-Flow will not read it.',
      '',
      'Take it out of the commit and delete it, then start T-Flow again:',
      `  git -C ${shellWord(root)} rm -r --cached --quiet ${shellWord(name)}`,
      `  rm -rf ${shellWord(join(root, name))}`,
    ].join('\n');
  }

  private howToMove(name: string): string {
    const former = shellWord(this.folder.formerState);
    return [
      `T-Flow did not start: ${name} is from an earlier version of T-Flow.`,
      '',
      `T-Flow keeps its state in ${this.homeName} now, and reads none from a checkout, which somebody else`,
      'may have filled.',
      '',
      'First stop the earlier T-Flow, if it still runs here: end the process whose pid is in',
      `${name}/server.json.`,
      '',
      "If the state is your own, move it to the repository's git folder, which no clone can bring. From",
      `there T-Flow moves it to ${this.homeName} when it starts:`,
      `  mv ${former} ${shellWord(this.state.path)}`,
      'If it is not, delete it:',
      `  rm -rf ${former}`,
      'Then start T-Flow again.',
    ].join('\n');
  }
}
