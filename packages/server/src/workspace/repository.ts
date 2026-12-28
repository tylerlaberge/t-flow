import { basename, isAbsolute } from 'node:path';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import type { Commands } from '../system/commands.js';
import { Git } from './git.js';

/** A line git prints that must hold something: a path, a commit. */
const PrintedLine = z.string().trim().min(1);

/** `owner/name` at the end of a remote's address: `git@github.com:owner/name.git`. */
const OWNER_AND_NAME = /[:/]([^/:\s]+\/[^/\s]+?)(?:\.git)?\/?$/;

/** The git repository T-Flow serves: where it is, what it is called, and what is checked out. */
export class Repository {
  private constructor(
    /** The top folder of the repository. */
    readonly root: string,
    /** `owner/name` from its remote, or its folder's name without one. */
    readonly name: string,
    /** git's own folder, which every checkout of the repository shares: `.git`, as a whole path. */
    readonly gitFolder: string,
    readonly git: Git,
  ) {}

  /** The repository this folder is in. T-Flow does not start outside one. */
  static async open(commands: Commands, directory: string): Promise<Repository> {
    const top = await new Git(commands, directory).attempt('rev-parse', '--show-toplevel');
    if (top.exitCode !== 0) {
      throw new CannotStart(
        `T-Flow runs in a git repository, and ${directory} is not a git repository.`,
      );
    }
    const root = PrintedLine.parse(top.stdout);
    const git = new Git(commands, root);
    const remote = await git.attempt('remote', 'get-url', 'origin');
    const named =
      remote.exitCode === 0 ? OWNER_AND_NAME.exec(remote.stdout.trim())?.[1] : undefined;
    const gitFolder = await Repository.gitFolderAt(git, root);
    // An older git takes the option for a name, and prints it back.
    if (gitFolder === null) throw new CannotStart('T-Flow needs git 2.31 or later.');
    return new Repository(root, named ?? basename(root), gitFolder, git);
  }

  /** True for any checkout of this repository: the one T-Flow runs in, or another worktree of it. */
  async isCheckedOutIn(directory: string): Promise<boolean> {
    if (directory === this.root) return true;
    return (await Repository.gitFolderAt(this.git, directory)) === this.gitFolder;
  }

  /** The top folder of every checkout of the repository: this one, and each worktree git knows. */
  async checkouts(): Promise<string[]> {
    const listed = await this.git.attempt('worktree', 'list', '--porcelain');
    const beginning = 'worktree ';
    const lines = listed.stdout.split('\n').filter((line) => line.startsWith(beginning));
    return [this.root, ...lines.map((line) => line.slice(beginning.length))];
  }

  /** The commit that is checked out: where the branch of new work starts. */
  async headCommit(): Promise<string> {
    return PrintedLine.parse(await this.git.read('rev-parse', 'HEAD'));
  }

  /** The branch that is checked out, or the commit's short name when no branch is. */
  async checkedOut(): Promise<string> {
    const branch = await this.git.attempt('branch', '--show-current');
    if (branch.exitCode === 0 && branch.stdout.trim()) return branch.stdout.trim();
    const commit = await this.git.attempt('rev-parse', '--short', 'HEAD');
    return commit.exitCode === 0 ? commit.stdout.trim() : 'HEAD';
  }

  private static async gitFolderAt(git: Git, directory: string): Promise<string | null> {
    const asked = await git.attempt(
      '-C',
      directory,
      'rev-parse',
      '--path-format=absolute',
      '--git-common-dir',
    );
    const path = asked.stdout.replace(/\n$/, '');
    return asked.exitCode === 0 && isAbsolute(path) ? path : null;
  }

  /** Every local branch, by name. */
  async branches(): Promise<Set<string>> {
    const listed = await this.git.read('for-each-ref', '--format=%(refname:short)', 'refs/heads/');
    return new Set(z.array(PrintedLine).parse(listed.split('\n').filter(Boolean)));
  }
}
