import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { FileStore } from '../../src/attachments/file-store.js';
import { WorkRepository } from '../../src/board/work.repository.js';
import { FlowsFile } from '../../src/flows/flows-file.js';
import { FlowsReader } from '../../src/flows/flows-reader.js';
import { GitHubCli } from '../../src/github/github-cli.js';
import { Issues } from '../../src/github/issues.js';
import { UsageRepository } from '../../src/project/usage.repository.js';
import { Answers } from '../../src/repositories/answers.js';
import { Offers } from '../../src/repositories/offers.js';
import { type Opened, Openings } from '../../src/repositories/openings.js';
import {
  RegisterRepository,
  type RepositoryRecord,
} from '../../src/repositories/register.repository.js';
import { type ComingAndGoing, Repositories } from '../../src/repositories/repositories.js';
import { RepositoryOnBoard } from '../../src/repositories/repository-on-board.js';
import { Workplaces } from '../../src/repositories/workplaces.js';
import { HomeFolder } from '../../src/server/home-folder.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { SystemClock } from '../../src/system/clock.js';
import { RandomIds } from '../../src/system/id-generator.js';
import { InTurn } from '../../src/system/in-turn.js';
import { Inventory } from '../../src/trust/inventory.js';
import { RepositoryFiles } from '../../src/trust/repository-files.js';
import { TrustRepository } from '../../src/trust/trust.repository.js';
import { BoardMove } from '../../src/upgrade/board-move.js';
import { BaseBranch } from '../../src/workspace/base-branch.js';
import { Repository } from '../../src/workspace/repository.js';
import type { Claims } from '../../src/workspace/workspace.js';
import { WorktreeKeeper } from '../../src/workspace/worktree-keeper.js';
import { TickingClock } from './ticking-clock.js';

const run = promisify(execFile);

/** A folder of a test's own, with git repositories in it. */
export class Disk {
  private constructor(readonly path: string) {}

  static async make(): Promise<Disk> {
    return new Disk(await realpath(await mkdtemp(join(tmpdir(), 't-flow-board-'))));
  }

  /** Makes a git repository with one commit, and gives its folder. */
  async repository(name: string): Promise<string> {
    const root = join(this.path, name);
    await mkdir(root, { recursive: true });
    await writeFile(join(root, 'README.md'), `# ${name}\n`);
    await this.git(root, 'init', '--quiet', '--initial-branch', 'main');
    await this.git(root, 'add', '.');
    await this.git(root, 'commit', '--quiet', '--message', 'Begin');
    return root;
  }

  async git(root: string, ...args: string[]): Promise<string> {
    const who = ['-c', 'user.name=Dana', '-c', 'user.email=dana@example.com'];
    return (await run('git', [...who, ...args], { cwd: root })).stdout.trim();
  }

  remove(): Promise<void> {
    return rm(this.path, { recursive: true, force: true });
  }
}

/** What a server has of its board, opened on a home folder of the test's, with no agents. */
export class OpenedBoard {
  readonly told: string[] = [];

  private constructor(
    readonly home: HomeFolder,
    readonly database: Database,
    readonly repositories: Repositories,
    readonly answers: Answers,
    readonly offers: Offers,
    readonly workplaces: Workplaces,
    readonly openings: Openings,
    readonly works: WorkRepository,
    readonly files: FileStore,
    readonly usage: UsageRepository,
  ) {}

  static async in(disk: Disk): Promise<OpenedBoard> {
    const home = HomeFolder.of({}, join(disk.path, 'dana'));
    await home.prepare();
    const commands = new ChildProcessCommands();
    const clock = new TickingClock();
    const database = new Database(home.database);
    database.migrate(MIGRATIONS);
    const files = new FileStore(home.files, home.filesForAgents);
    const register = new RegisterRepository(database);
    const trusts = new TrustRepository(database);
    const boardMove = new BoardMove(
      home,
      database,
      files,
      register,
      commands,
      new SystemClock(),
      new RandomIds(),
      { error: () => {} },
    );
    await boardMove.putRight();
    const works = new WorkRepository(database);
    const worktreesOf = (repository: Repository, claims?: Claims) =>
      new WorktreeKeeper(repository, resolve(repository.root, '.t-flow/worktrees'), claims);
    const toolsFor = (record: RepositoryRecord) => {
      const repository = Repository.known(commands, record);
      const worktrees = worktreesOf(repository, {
        branches: () => works.branchesInUse(record.id),
        worktrees: () => works.worktreesInUse(),
      });
      return {
        repository,
        worktrees,
        issues: new Issues(new GitHubCli(commands, home.path), repository, worktrees),
        baseBranch: new BaseBranch(repository),
        inventory: new Inventory(
          new RepositoryFiles(repository),
          repository.root,
          worktrees.directory,
        ),
      };
    };
    const repositories = new Repositories(
      register,
      trusts,
      (record) => new RepositoryOnBoard(record, toolsFor(record), toolsFor, trusts),
      { error: () => {} },
    );
    const offers = new Offers(repositories, trusts, works);
    const inTurn = new InTurn();
    const answers = new Answers({
      repositories,
      offers,
      trusts,
      works,
      database,
      inTurn,
      clock,
    });
    const workplaces = new Workplaces({
      repositories,
      works,
      tell: () => {},
      log: { error: () => {} },
    });
    const flows = new FlowsFile(home.flowsFile, 'flows.yaml', new FlowsReader('flows.yaml'));
    const openings = new Openings({
      home,
      commands,
      repositories,
      register,
      trusts,
      boardMove,
      flows,
      works,
      worktreesOf,
      offers,
      inTurn,
      clock,
    });
    const usage = new UsageRepository(database);
    return new OpenedBoard(
      home,
      database,
      repositories,
      answers,
      offers,
      workplaces,
      openings,
      works,
      files,
      usage,
    );
  }

  open(root: string): Promise<Opened> {
    return this.openings.open(root);
  }

  /**
   * Opens a repository, and leaves the home folder as a kill does right after its board was taken in:
   * all is there, and nobody has read it back.
   */
  async beCutOffBeforeReadingBack(root: string): Promise<void> {
    this.database.execute(`CREATE TEMP TRIGGER cut_off BEFORE UPDATE OF board_to_check ON repositories
      WHEN NEW.board_to_check IS NULL BEGIN SELECT RAISE(ABORT, 'cut off'); END;`);
    await this.open(root).catch(() => undefined);
    this.database.execute('DROP TRIGGER cut_off');
  }

  /** Follows the repositories as a server does, and notes in `told` what it would do. */
  async follow(): Promise<void> {
    const follower: ComingAndGoing = {
      toTakeUp: async (repositories) => async () => {
        this.told.push(`up: ${repositories.join(' ')}`);
      },
      gone: async (repository) => void this.told.push(`gone: ${repository}`),
      changed: () => {},
    };
    await this.repositories.begin(follower);
  }

  /** Every row of a table, for a test to see what is really kept. */
  rows(table: string): Record<string, unknown>[] {
    return this.database.all(`SELECT * FROM ${table}`);
  }

  close(): void {
    this.repositories.stop();
    this.database.close();
  }
}
