import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  chmod,
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { readsFilesAtHome } from './built-t-flow.js';
import { SlowChecks } from './slow-checks.js';
import { modesUnder, pathExists, TFlowHome } from './t-flow-home.js';

const run = promisify(execFile);
const fixtures = fileURLToPath(new URL('../../fixtures/', import.meta.url));
const fakeGh = fileURLToPath(new URL('./fake-gh.mjs', import.meta.url));
const slowCheck = fileURLToPath(new URL('./slow-check.sh', import.meta.url));

export type GitHubState = 'signed-in' | 'signed-out' | 'not-installed';

/** What runs as an agent: a puppet a test drives, or Claude itself (the live tests only). */
export type AgentRuntime = 'puppet' | 'claude';

/**
 * What a real agent may do without asking the human: what Claude Code's auto mode lets through,
 * nothing, edits to files, or anything.
 */
export type AgentPermissions = 'auto' | 'ask' | 'accept-edits' | 'bypass';

/** What a flow's work is given as: a GitHub issue, or a description in the human's own words. */
export type FlowInput = 'issue' | 'description';

/** The commands of which only so many may run at once, by how each begins. */
export interface HeavySetting {
  limit: number;
  commands: string[];
}

export interface ProjectOptions {
  /** A file of `fixtures/flows`, or `null` for a repository that has never run T-Flow. */
  flows: string | null;
  /** What the default flow of that file takes: a description as the file has it, or an issue. */
  defaultFlowTakes: FlowInput;
  /** How many agents may run at once. */
  agentLimit: number;
  /** The model the settings name for every agent. `null`: they name none. */
  agentModel: string | null;
  /** The heavy commands, and how many may run at once. `null`: the settings name none. */
  heavy: HeavySetting | null;
  /** Whether the GitHub CLI is there for the server, and signed in. */
  github: GitHubState;
  runtime: AgentRuntime;
  /** Whether the server's environment lets puppets run as agents, as only T-Flow's own tests do. */
  puppetsLetIn: boolean;
  permissions: AgentPermissions;
  /**
   * Whether it is a repository that only an earlier version of T-Flow ever ran in: the flows and the
   * settings are in its checkout, and there is no home folder yet.
   */
  fromBefore: boolean;
  /**
   * Whether the settings leave the worktrees where T-Flow puts them by itself: in `.t-flow/worktrees`
   * of the repository. Otherwise they go outside of it, in the test's folder.
   */
  usualWorktrees: boolean;
}

/** A folder a command is typed in, and the environment it is typed in. */
export interface Place {
  readonly directory: string;
  readonly environment: NodeJS.ProcessEnv;
  /** The name T-Flow has for the repository there. `null`: the folder is in none. */
  readonly id: string | null;
}

export interface FakePullRequest {
  number: number;
  url: string;
  title: string;
  headRefName: string;
  isDraft: boolean;
  state: 'OPEN' | 'MERGED' | 'CLOSED';
}

/** What every project of one test has in common: the developer, their machine and their home. */
interface Machine {
  /** The temporary folder that all of the test is in. */
  root: string;
  options: ProjectOptions;
  /** Whether the flows and the settings are in the home folder, and not in the checkout. */
  filesAreAtHome: boolean;
  /** Where `T_FLOW_HOME` says the home folder is. `null`: it is not set. */
  homeNamed: string | null;
}

/**
 * A git repository made for one test, as a developer's own would be: a few committed files and a
 * GitHub remote. T-Flow is started in it. Its agents are puppets, and its `gh` is a stand-in that
 * serves `fixtures/issues.json`. The developer has a home folder for T-Flow, made for the test too.
 */
export class TempProject implements Place {
  private constructor(
    private readonly machine: Machine,
    /** The folder of the root that the repository is in, or this checkout of it: `forks/switchyard`. */
    private readonly folder: string,
    /** The name T-Flow has for the repository: its folder's, while no other has that. */
    readonly id = basename(folder),
    /** The repository's name on GitHub. */
    private readonly name = basename(folder),
  ) {}

  static async create(options: ProjectOptions): Promise<TempProject> {
    // The real path, as git prints it: on macOS the temporary folder is behind a link.
    const root = await realpath(await mkdtemp(join(tmpdir(), 't-flow-e2e-')));
    const filesAreAtHome = !options.fromBefore && (await readsFilesAtHome());
    const homeNamed = join(root, 'home', '.t-flow');
    const project = new TempProject({ root, options, filesAreAtHome, homeNamed }, 'switchyard');
    await project.makeRepository();
    await project.installGitHubCli(options.github);
    await project.installSlowCheck();
    await project.installBrowser();
    await project.setUpFiles();
    return project;
  }

  private get root(): string {
    return this.machine.root;
  }

  private get options(): ProjectOptions {
    return this.machine.options;
  }

  /** The repository T-Flow is started in. */
  get directory(): string {
    return join(this.root, this.folder);
  }

  /** Where T-Flow keeps everything of the developer's: `~/.t-flow`, unless `T_FLOW_HOME` differs. */
  get home(): TFlowHome {
    return new TFlowHome(this.machine.homeNamed ?? join(this.root, 'home', '.t-flow'));
  }

  /** Sets `T_FLOW_HOME` for every command from now on. `null`: it is not set at all. */
  tFlowHomeIs(directory: string | null): void {
    this.machine.homeNamed = directory;
  }

  /** The slow checks its agents run: the program `check`. */
  get slowChecks(): SlowChecks {
    return new SlowChecks(join(this.root, 'checks'));
  }

  /** Where this project's settings put each piece of work's worktree. */
  get worktreesDirectory(): string {
    return this.options.usualWorktrees
      ? this.path('.t-flow/worktrees')
      : join(this.root, 'worktrees');
  }

  /**
   * The environment the server runs in: nothing of the developer's machine but node and git. A
   * real agent also gets the developer's home and API key, which hold its way to sign in.
   */
  get environment(): NodeJS.ProcessEnv {
    const path = [join(this.root, 'bin'), dirname(process.execPath), '/usr/bin', '/bin'];
    const isolated = {
      PATH: path.join(':'),
      HOME: join(this.root, 'home'),
      FAKE_GH_STATE: join(this.root, 'github.json'),
      GIT_CONFIG_GLOBAL: join(this.root, 'gitconfig'),
      SLOW_CHECKS: this.slowChecks.folder,
      OPENED_ADDRESSES: this.openedAddresses,
      ...(this.machine.homeNamed === null ? {} : { T_FLOW_HOME: this.machine.homeNamed }),
      ...(this.options.puppetsLetIn ? { T_FLOW_PUPPET: '1' } : {}),
    };
    if (this.options.runtime === 'puppet') return this.awayFromTheRealHome(isolated);
    return this.awayFromTheRealHome({
      ...isolated,
      HOME: process.env.HOME,
      USER: process.env.USER,
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    });
  }

  /**
   * The last check before a command runs: whatever a test has set, T-Flow's home folder is in the
   * test's own temporary folder. The one of whoever runs the tests holds their real work.
   */
  private awayFromTheRealHome(environment: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
    const home = environment.T_FLOW_HOME || join(environment.HOME ?? '/', '.t-flow');
    const fromRoot = relative(this.root, isAbsolute(home) ? home : join(this.directory, home));
    if (fromRoot === '' || fromRoot.startsWith('..') || isAbsolute(fromRoot)) {
      throw new Error(`A test would use the T-Flow home folder ${home}, which is not its own.`);
    }
    return environment;
  }

  path(...segments: string[]): string {
    return join(this.directory, ...segments);
  }

  async write(relativePath: string, content: string): Promise<void> {
    await mkdir(dirname(this.path(relativePath)), { recursive: true });
    await writeFile(this.path(relativePath), content);
  }

  read(relativePath: string): Promise<string> {
    return readFile(this.path(relativePath), 'utf8');
  }

  async exists(relativePath: string): Promise<boolean> {
    return pathExists(this.path(relativePath));
  }

  /** Deletes a file or a folder of the repository. */
  delete(relativePath: string): Promise<void> {
    return rm(this.path(relativePath), { recursive: true, force: true });
  }

  // The developer's flows and settings

  /** Where the flows file is on disk. */
  get flowsPath(): string {
    return this.fileOfTheDevelopers('flows.yaml');
  }

  /** Where the settings file is on disk. */
  get settingsPath(): string {
    return this.fileOfTheDevelopers('settings.yaml');
  }

  readFlows(): Promise<string> {
    return readFile(this.flowsPath, 'utf8');
  }

  /** Replaces the flows file, as an edit in the developer's editor would. */
  writeFlows(yaml: string): Promise<void> {
    return writeWhole(this.flowsPath, yaml);
  }

  /** Replaces the flows file with one of the fixture files. */
  async useFlows(fixtureName: string): Promise<void> {
    const yaml = await flowsOf(fixtureName);
    await this.writeFlows(
      this.options.defaultFlowTakes === 'issue' ? withADefaultFlowThatTakesAnIssue(yaml) : yaml,
    );
  }

  deleteFlows(): Promise<void> {
    return rm(this.flowsPath, { force: true });
  }

  /** Replaces the settings file, as an edit in the developer's editor would. */
  writeSettings(yaml: string): Promise<void> {
    return writeWhole(this.settingsPath, yaml);
  }

  deleteSettings(): Promise<void> {
    return rm(this.settingsPath, { force: true });
  }

  private fileOfTheDevelopers(name: string): string {
    return this.machine.filesAreAtHome ? this.home.path(name) : this.path('.t-flow', name);
  }

  async git(...args: string[]): Promise<string> {
    const { stdout } = await run('git', args, { cwd: this.directory, env: this.environment });
    return stdout.trim();
  }

  /** Runs git in the worktree of a piece of work, as its agent would. */
  gitIn(work: { worktree: string | null }, ...args: string[]): Promise<string> {
    if (!work.worktree) throw new Error('This work has no worktree.');
    return this.git('-C', work.worktree, ...args);
  }

  async branches(): Promise<string[]> {
    const output = await this.git('branch', '--format=%(refname:short)');
    return output.split('\n').filter(Boolean);
  }

  /** The worktrees T-Flow made, as git lists them: every one but the repository itself. */
  async worktrees(): Promise<string[]> {
    const output = await this.git('worktree', 'list', '--porcelain');
    return output
      .split('\n')
      .filter((line) => line.startsWith('worktree '))
      .map((line) => line.slice('worktree '.length))
      .filter((path) => path !== this.directory);
  }

  // Other checkouts, other repositories, and folders that are none

  /** What another developer gets of this repository: what was committed, and nothing else. */
  async clone(): Promise<TempProject> {
    await this.git('clone', '--quiet', this.directory, join(this.root, 'clone'));
    return new TempProject(this.machine, 'clone');
  }

  /** Another worktree of the same repository, on a branch of its own. */
  async checkOutBeside(branch: string): Promise<TempProject> {
    await this.git('worktree', 'add', '--quiet', '-b', branch, join(this.root, 'beside'));
    return new TempProject(this.machine, 'beside', this.id);
  }

  /** The repository's folder copied whole, git's own folder included. */
  async copy(): Promise<TempProject> {
    await cp(this.directory, join(this.root, 'copy'), { recursive: true });
    return new TempProject(this.machine, 'copy');
  }

  /** Another repository of the same developer, `quietloop/ledger`, in a folder of the test's. */
  async another(folder = 'ledger'): Promise<TempProject> {
    const other = new TempProject(this.machine, folder);
    await other.makeRepository();
    if (!this.machine.filesAreAtHome) await other.setUpFiles();
    return other;
  }

  /** A folder of the developer's that is in no git repository. */
  async folderOfNoRepository(): Promise<Place> {
    const directory = join(this.root, 'notes');
    await mkdir(directory, { recursive: true });
    return { directory, environment: this.environment, id: null };
  }

  /** Pushes every branch to the repository's remote: what a clone gets from now on. */
  async push(): Promise<void> {
    await this.git('push', '--quiet', '--force', this.remote, '--all');
  }

  /** Deletes the developer's local copy, git's own folder and all. The remote is what is left. */
  deleteLocalCopy(): Promise<void> {
    return rm(this.directory, { recursive: true, force: true });
  }

  /** Clones the repository from its remote, as the developer does who has deleted their copy. */
  async cloneFromRemote(folder: string = this.folder): Promise<TempProject> {
    const { environment } = this;
    const place = join(this.root, folder);
    await run('git', ['clone', '--quiet', this.remote, place], {
      cwd: this.root,
      env: environment,
    });
    const clone = new TempProject(this.machine, folder, basename(folder), this.name);
    await clone.git('remote', 'set-url', 'origin', this.addressOnGitHub);
    if (!this.machine.filesAreAtHome) await clone.setUpFiles();
    return clone;
  }

  /** Moves the repository's folder to another place, or to another name. */
  async moveTo(folder: string): Promise<TempProject> {
    await mkdir(dirname(join(this.root, folder)), { recursive: true });
    await rename(this.directory, join(this.root, folder));
    return new TempProject(this.machine, folder, this.id, this.name);
  }

  /** Commits every file of the checkout, the ones git is told to ignore too. */
  async commitEverything(): Promise<void> {
    await this.git('add', '--all', '--force');
    await this.git('commit', '--quiet', '--allow-empty', '--message', 'Commit everything');
  }

  /** Every address the developer's browser was told to open, as another user of the machine sees it. */
  async addressesOpened(): Promise<string[]> {
    if (!(await pathExists(this.openedAddresses))) return [];
    return (await readFile(this.openedAddresses, 'utf8')).split('\n').filter(Boolean);
  }

  /** Makes the board one on which the human has not been asked yet whether they trust anything. */
  forgetTrust(): void {
    const atHome = this.home.path('t-flow.db');
    const isAtHome = existsSync(atHome);
    const board = new DatabaseSync(isAtHome ? atHome : this.path('.git/t-flow/t-flow.db'));
    board.exec(
      isAtHome
        ? 'DELETE FROM trust;'
        : "DROP TABLE trust; DELETE FROM migrations WHERE name = 'trust';",
    );
    board.close();
  }

  /** A path outside the repository, beside it. */
  outside(name: string): string {
    return join(this.root, name);
  }

  /** Puts a link in the place of a file or a folder of the repository. */
  async link(relativePath: string, target: string): Promise<void> {
    await this.delete(relativePath);
    await mkdir(dirname(this.path(relativePath)), { recursive: true });
    await symlink(target, this.path(relativePath));
  }

  /** Every file and folder under a folder, and the folder itself as `.`, with who may use it: `600`. */
  modesUnder(relativePath: string): Promise<Record<string, string>> {
    return modesUnder(this.path(relativePath));
  }

  async setGitHub(state: GitHubState): Promise<void> {
    await this.installGitHubCli(state);
  }

  /** Makes a pull request exist on the stand-in GitHub, as if the agent had opened it. */
  async addPullRequest(pullRequest: FakePullRequest): Promise<void> {
    const file = join(this.root, 'github.json');
    const state = JSON.parse(await readFile(file, 'utf8'));
    state.pullRequests = [...(state.pullRequests ?? []), pullRequest];
    await writeFile(file, JSON.stringify(state, null, 2));
  }

  /** Tries again for a moment: a command that an agent left running may still write a last file. */
  remove(): Promise<void> {
    return rm(this.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }

  private get addressOnGitHub(): string {
    return `git@github.com:quietloop/${this.name}.git`;
  }

  /** The repository its remote stands for, on this machine: no test goes over the network. */
  private get remote(): string {
    return join(this.root, 'remotes', `${this.name}.git`);
  }

  private async makeRepository(): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    await mkdir(join(this.root, 'home'), { recursive: true });
    await writeFile(
      join(this.root, 'gitconfig'),
      '[user]\n\tname = Test Developer\n\temail = developer@example.test\n[init]\n\tdefaultBranch = main\n',
    );
    await this.git('init', '--quiet', '--initial-branch=main');
    await this.git('remote', 'add', 'origin', this.addressOnGitHub);
    await this.write('README.md', `# ${this.name}\n\nDelivers webhooks.\n`);
    await this.write('src/delivery/worker.ts', 'export const RETRY_SECONDS = 30;\n');
    await this.git('add', '--all');
    await this.git('commit', '--quiet', '--message', `Start ${this.name}`);
    await run('git', ['init', '--quiet', '--bare', this.remote], { env: this.environment });
  }

  private async setUpFiles(): Promise<void> {
    await this.writeSettingsOfTheTest();
    if (this.options.flows) await this.useFlows(this.options.flows);
  }

  private async installGitHubCli(state: GitHubState): Promise<void> {
    const bin = join(this.root, 'bin');
    await mkdir(bin, { recursive: true });
    await rm(join(bin, 'gh'), { force: true });
    if (state !== 'not-installed') {
      await copyFile(fakeGh, join(bin, 'gh'));
      await chmod(join(bin, 'gh'), 0o755);
    }
    const issues = JSON.parse(await readFile(join(fixtures, 'issues.json'), 'utf8'));
    await writeFile(
      join(this.root, 'github.json'),
      JSON.stringify({ ...issues, signedIn: state === 'signed-in', pullRequests: [] }, null, 2),
    );
  }

  private get openedAddresses(): string {
    return join(this.root, 'opened');
  }

  /** The program that opens an address in a browser only notes what it was started with. */
  private async installBrowser(): Promise<void> {
    for (const opener of ['open', 'xdg-open']) {
      const program = join(this.root, 'bin', opener);
      await writeFile(program, '#!/bin/sh\nprintf "%s\\n" "$@" >> "$OPENED_ADDRESSES"\n');
      await chmod(program, 0o755);
    }
  }

  private async installSlowCheck(): Promise<void> {
    await copyFile(slowCheck, join(this.root, 'bin', 'check'));
    await chmod(join(this.root, 'bin', 'check'), 0o755);
  }

  /** Puppet agents, so that a test says what each agent does, and worktrees inside the test's folder. */
  private writeSettingsOfTheTest(): Promise<void> {
    const { runtime, permissions, heavy } = this.options;
    const model =
      this.options.agentModel ??
      (runtime === 'claude' ? (process.env.T_FLOW_LIVE_MODEL ?? 'claude-haiku-5-5') : null);
    return this.writeSettings(
      [
        'agents:',
        `  runtime: ${runtime}`,
        `  limit: ${this.options.agentLimit}`,
        ...(model === null ? [] : [`  model: ${model}`]),
        `  permissions: ${permissions}`,
        ...(heavy === null ? [] : [`  heavy: ${JSON.stringify(heavy)}`]),
        ...(this.options.usualWorktrees
          ? []
          : ['worktrees:', `  directory: ${this.worktreesDirectory}`]),
        '',
      ].join('\n'),
    );
  }
}

/** The same flows, with `input: issue` written into the one marked as the default. */
function withADefaultFlowThatTakesAnIssue(yaml: string): string {
  return yaml.replace(/^(\s+)default: true$/m, '$1default: true\n$1input: issue');
}

/** A file of `fixtures/flows`, as it is written. */
export function flowsOf(fixtureName: string): Promise<string> {
  return readFile(join(fixtures, 'flows', fixtureName), 'utf8');
}

async function writeWhole(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

export { pathExists };
