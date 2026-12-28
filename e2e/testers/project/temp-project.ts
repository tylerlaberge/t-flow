import { execFile } from 'node:child_process';
import {
  access,
  chmod,
  copyFile,
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { SlowChecks } from './slow-checks.js';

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
}

export interface FakePullRequest {
  number: number;
  url: string;
  title: string;
  headRefName: string;
  isDraft: boolean;
  state: 'OPEN' | 'MERGED' | 'CLOSED';
}

/**
 * A git repository made for one test, as a developer's own would be: a few committed files and a
 * GitHub remote. T-Flow is started in it. Its agents are puppets, and its `gh` is a stand-in that
 * serves `fixtures/issues.json`.
 */
export class TempProject {
  private constructor(
    private readonly root: string,
    private readonly options: ProjectOptions,
    /** The folder of the root that the repository is in, or this checkout of it. */
    private readonly folder = 'switchyard',
  ) {}

  static async create(options: ProjectOptions): Promise<TempProject> {
    // The real path, as git prints it: on macOS the temporary folder is behind a link.
    const root = await realpath(await mkdtemp(join(tmpdir(), 't-flow-e2e-')));
    const project = new TempProject(root, options);
    await project.makeRepository();
    await project.installGitHubCli(options.github);
    await project.installSlowCheck();
    await project.installBrowser();
    await project.writeSettings();
    if (options.flows) await project.useFlows(options.flows);
    return project;
  }

  /** The repository T-Flow is started in. */
  get directory(): string {
    return join(this.root, this.folder);
  }

  /** The slow checks its agents run: the program `check`. */
  get slowChecks(): SlowChecks {
    return new SlowChecks(join(this.root, 'checks'));
  }

  /** Where this project's settings put each piece of work's worktree. */
  get worktreesDirectory(): string {
    return join(this.root, 'worktrees');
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
      ...(this.options.puppetsLetIn ? { T_FLOW_PUPPET: '1' } : {}),
    };
    if (this.options.runtime === 'puppet') return isolated;
    return {
      ...isolated,
      HOME: process.env.HOME,
      USER: process.env.USER,
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    };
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

  /** Replaces `.t-flow/flows.yaml` with one of the fixture files. */
  async useFlows(fixtureName: string): Promise<void> {
    const yaml = await readFile(join(fixtures, 'flows', fixtureName), 'utf8');
    await this.writeFlows(
      this.options.defaultFlowTakes === 'issue' ? withADefaultFlowThatTakesAnIssue(yaml) : yaml,
    );
  }

  /** Replaces `.t-flow/flows.yaml`, as an edit in the developer's editor would. */
  writeFlows(yaml: string): Promise<void> {
    return this.write('.t-flow/flows.yaml', yaml);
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

  /** What another developer gets of this repository: what was committed, and nothing else. */
  async clone(): Promise<TempProject> {
    await this.git('clone', '--quiet', this.directory, join(this.root, 'clone'));
    return new TempProject(this.root, this.options, 'clone');
  }

  /** Another worktree of the same repository, on a branch of its own. */
  async checkOutBeside(branch: string): Promise<TempProject> {
    await this.git('worktree', 'add', '--quiet', '-b', branch, join(this.root, 'beside'));
    return new TempProject(this.root, this.options, 'beside');
  }

  /** The repository's folder copied whole, git's own folder included. */
  async copy(): Promise<TempProject> {
    await cp(this.directory, join(this.root, 'copy'), { recursive: true });
    return new TempProject(this.root, this.options, 'copy');
  }

  /** Commits every file of the checkout, the ones git is told to ignore too. */
  async commitEverything(): Promise<void> {
    await this.git('add', '--all', '--force');
    await this.git('commit', '--quiet', '--message', 'Commit everything');
  }

  /** Puts T-Flow's state where T-Flow kept it before the git folder: in the checkout. */
  async keepStateAsBefore(): Promise<void> {
    await rename(this.path('.git/t-flow'), this.path('.t-flow/state'));
  }

  /** Every address the developer's browser was told to open, as another user of the machine sees it. */
  async addressesOpened(): Promise<string[]> {
    if (!(await pathExists(this.openedAddresses))) return [];
    return (await readFile(this.openedAddresses, 'utf8')).split('\n').filter(Boolean);
  }

  /** Makes the board one that a version of T-Flow kept which did not ask for trust yet. */
  forgetTrust(): void {
    const board = new DatabaseSync(this.path('.git/t-flow/t-flow.db'));
    board.exec("DROP TABLE trust; DELETE FROM migrations WHERE name = 'trust';");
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
  async modesUnder(relativePath: string): Promise<Record<string, string>> {
    const names = await readdir(this.path(relativePath), { recursive: true });
    const modes = ['.', ...names].map(async (name): Promise<[string, string]> => {
      const { mode } = await lstat(this.path(relativePath, name));
      return [name, (mode & 0o777).toString(8).padStart(3, '0')];
    });
    return Object.fromEntries(await Promise.all(modes));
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

  private async makeRepository(): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    await mkdir(join(this.root, 'home'), { recursive: true });
    await writeFile(
      join(this.root, 'gitconfig'),
      '[user]\n\tname = Test Developer\n\temail = developer@example.test\n[init]\n\tdefaultBranch = main\n',
    );
    await this.git('init', '--quiet', '--initial-branch=main');
    await this.git('remote', 'add', 'origin', 'git@github.com:quietloop/switchyard.git');
    await this.write('README.md', '# switchyard\n\nDelivers webhooks.\n');
    await this.write('src/delivery/worker.ts', 'export const RETRY_SECONDS = 30;\n');
    await this.git('add', '--all');
    await this.git('commit', '--quiet', '--message', 'Start switchyard');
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
  private writeSettings(): Promise<void> {
    const { runtime, permissions, heavy } = this.options;
    const model =
      this.options.agentModel ??
      (runtime === 'claude' ? (process.env.T_FLOW_LIVE_MODEL ?? 'claude-haiku-5-5') : null);
    return this.write(
      '.t-flow/settings.yaml',
      [
        'agents:',
        `  runtime: ${runtime}`,
        `  limit: ${this.options.agentLimit}`,
        ...(model === null ? [] : [`  model: ${model}`]),
        `  permissions: ${permissions}`,
        ...(heavy === null ? [] : [`  heavy: ${JSON.stringify(heavy)}`]),
        'worktrees:',
        `  directory: ${this.worktreesDirectory}`,
        '',
      ].join('\n'),
    );
  }
}

/** The same flows, with `input: issue` written into the one marked as the default. */
function withADefaultFlowThatTakesAnIssue(yaml: string): string {
  return yaml.replace(/^(\s+)default: true$/m, '$1default: true\n$1input: issue');
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
