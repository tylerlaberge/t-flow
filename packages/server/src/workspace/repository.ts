import { basename, dirname, isAbsolute } from 'node:path';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import type { Commands } from '../system/commands.js';
import { isFolder, isNoFolder } from '../system/what-is-there.js';
import { Git, GitFailure } from './git.js';
import { onDisk } from './on-disk.js';

/** What git says in a folder of no repository, and in one that has no checkout around it. */
export const NO_REPOSITORY =
  /not a git repository|must be run in a work tree|cannot change to '.*': (No such file|Not a directory)/;

/** What git says, in any version, where nothing was ever committed on the branch that is checked out. */
const NO_COMMITS = /your current branch '(.+)' does not have any commits yet/;

/** A line git prints that must hold something: a path, a commit. */
const PrintedLine = z.string().trim().min(1);

/** `owner/name` at the end of a remote's address: `git@github.com:owner/name.git`. */
const OWNER_AND_NAME = /[:/]([^/:\s]+\/[^/\s]+?)(?:\.git)?\/?$/;

/** A line of `git remote -v`: `origin<tab>git@github.com:owner/name.git (fetch)`. */
const LISTED_REMOTE = /^[^\t\n]+\t(.+) \((?:fetch|push)\)/gm;

/** What is known of a repository without asking git: enough to find it again. */
export interface RepositoryPlace {
  /** The top folder of the checkout. */
  readonly root: string;
  /** `owner/name` from its remote, or its folder's name without one. */
  readonly name: string;
  /** git's own folder, which every checkout of the repository shares: `.git`, as a whole path. */
  readonly gitFolder: string;
  /** The address of the remote `origin`. `null`: it has none. */
  readonly remote: string | null;
}

/** A worktree of a repository, as git has it on its list. */
export interface ListedWorktree {
  path: string;
  /** The branch it has checked out. `null`: none. */
  branch: string | null;
  /** Whether somebody told git to keep what it has of it, as for one on a disk that is often unplugged. */
  isLocked: boolean;
}

/** A git repository T-Flow works in: where it is, what it is called, and what is checked out. */
export class Repository implements RepositoryPlace {
  readonly root: string;
  readonly name: string;
  readonly gitFolder: string;
  readonly remote: string | null;
  readonly git: Git;

  private constructor(
    private readonly commands: Commands,
    place: RepositoryPlace,
  ) {
    this.root = place.root;
    this.name = place.name;
    this.gitFolder = place.gitFolder;
    this.remote = place.remote;
    this.git = new Git(commands, place.root);
  }

  /** The repository at a place that is known. Whether it is still there is another question. */
  static known(commands: Commands, place: RepositoryPlace): Repository {
    return new Repository(commands, place);
  }

  /** The repository this folder is in. `null`: it is in none. */
  static async find(commands: Commands, directory: string): Promise<Repository | null> {
    try {
      return await Repository.lookedUp(commands, directory);
    } catch (error) {
      if (error instanceof GitFailure) throw new CannotStart(error.message);
      throw error;
    }
  }

  private static async lookedUp(commands: Commands, directory: string): Promise<Repository | null> {
    const top = await new Git(commands, directory).attempt('rev-parse', '--show-toplevel');
    if (top.exitCode !== 0) {
      if (NO_REPOSITORY.test(top.stderr)) return null;
      // Any other word of git's is not that there is none: it may have one in sight, and not look at it.
      throw new CannotStart(top.stderr.trim() || `git could not say what ${directory} is in.`);
    }
    // On a disk that does not tell letters by their case, a place has as many names as there are ways
    // to type it. It is known here by the one that the disk itself has for it.
    const root = await onDisk(PrintedLine.parse(top.stdout));
    const git = new Git(commands, root);
    const gitFolder = await Repository.gitFolderAt(git, root);
    // An older git takes the option for a name, and prints it back.
    if (gitFolder === null) throw new CannotStart('T-Flow needs git 2.31 or later.');
    const asked = await git.attempt('remote', 'get-url', 'origin');
    const remote = (asked.exitCode === 0 && asked.stdout.trim()) || null;
    const name = (remote && OWNER_AND_NAME.exec(remote)?.[1]) || Repository.folderOf(gitFolder);
    return new Repository(commands, { root, name, gitFolder, remote });
  }

  /** The same, where T-Flow cannot go on without one. */
  static async open(commands: Commands, directory: string): Promise<Repository> {
    const found = await Repository.find(commands, directory);
    if (found) return found;
    throw new CannotStart(await Repository.whyNoneIn(directory));
  }

  /** Why there is no repository in it, for whoever named the folder. */
  private static async whyNoneIn(directory: string): Promise<string> {
    if (await isFolder(directory)) return `${directory} is not a git repository.`;
    if (await isNoFolder(directory)) return `${directory} is a file, and not a folder.`;
    return `There is no folder ${directory}.`;
  }

  /** The name of the folder the repository was made in, whichever of its worktrees this is. */
  get folder(): string {
    return Repository.folderOf(this.gitFolder);
  }

  /** The checkout the repository was made with. `null`: its git folder is not inside of one. */
  get mainCheckout(): string | null {
    return basename(this.gitFolder) === '.git' ? dirname(this.gitFolder) : null;
  }

  /** The same place, looked up anew: what it is called now, and what its remote is. */
  again(): Promise<Repository | null> {
    return Repository.find(this.commands, this.root);
  }

  /** The same repository, seen from another of its checkouts. */
  seenFrom(root: string): Repository {
    return new Repository(this.commands, { ...this, root });
  }

  /** Whether git says, of this folder, that its git folder is the one of this repository. */
  async sharesGitFolder(directory: string): Promise<boolean> {
    return (await Repository.gitFolderAt(this.git, directory)) === this.gitFolder;
  }

  /**
   * Whether git has this checkout on its list. A folder is taken for one by what its own `.git` says, and
   * whoever made the folder wrote that.
   */
  async isListed(): Promise<boolean> {
    const listed = await Promise.all((await this.worktrees()).map(({ path }) => onDisk(path)));
    return listed.includes(this.root);
  }

  /** The top folder of every checkout of the repository: this one, and each worktree git knows. */
  async checkouts(): Promise<string[]> {
    return [this.root, ...(await this.worktrees()).map(({ path }) => path)];
  }

  /** Every worktree git has on its list, the main one first. One that was deleted may still be on it. */
  async worktrees(): Promise<ListedWorktree[]> {
    const listed = await this.git.read('worktree', 'list', '--porcelain');
    return listed.split('\n\n').flatMap((told) => {
      const path = /^worktree (.+)$/m.exec(told)?.[1];
      const branch = /^branch refs\/heads\/(.+)$/m.exec(told)?.[1];
      return path ? [{ path, branch: branch ?? null, isLocked: /^locked\b/m.test(told) }] : [];
    });
  }

  /** The addresses of all its remotes, as git goes to them. */
  async remotes(): Promise<string[]> {
    const listed = await this.git.read('remote', '-v');
    return [...listed.matchAll(LISTED_REMOTE)].flatMap(([, address]) => address ?? []);
  }

  /** The commit that is checked out: where the branch of new work starts. */
  async headCommit(): Promise<string> {
    // `--verify`: where there is no commit, git would take a file that is called HEAD for an answer.
    return PrintedLine.parse(await this.git.read('rev-parse', '--verify', 'HEAD'));
  }

  /**
   * The branch that is checked out, where nothing was ever committed on it. `null`: something was, or git
   * cannot read what. `git rev-parse` fails at both alike, and only `git log` tells them apart.
   */
  async branchWithoutCommits(): Promise<string | null> {
    const asked = await this.git.attempt('log', '--max-count=1', '--format=%H');
    return NO_COMMITS.exec(asked.stderr)?.[1] ?? null;
  }

  /** Whether anything was ever committed in it, or fetched, on whichever branch. */
  async hasCommits(): Promise<boolean> {
    return (await this.git.read('for-each-ref', '--count=1', '--format=%(refname)')) !== '';
  }

  /** The branch that is checked out, or the commit's short name when no branch is. */
  async checkedOut(): Promise<string> {
    const branch = await this.git.attempt('branch', '--show-current');
    if (branch.exitCode === 0 && branch.stdout.trim()) return branch.stdout.trim();
    const commit = await this.git.attempt('rev-parse', '--short', 'HEAD');
    return commit.exitCode === 0 ? commit.stdout.trim() : 'HEAD';
  }

  /** Every local branch, by name. */
  async branches(): Promise<Set<string>> {
    const listed = await this.git.read('for-each-ref', '--format=%(refname:short)', 'refs/heads/');
    return new Set(z.array(PrintedLine).parse(listed.split('\n').filter(Boolean)));
  }

  /** `switchyard`, of `/home/dana/switchyard/.git` and of `/srv/switchyard.git`. */
  private static folderOf(gitFolder: string): string {
    const own = basename(gitFolder);
    return own === '.git' ? basename(dirname(gitFolder)) : own.replace(/\.git$/, '');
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
    return asked.exitCode === 0 && isAbsolute(path) ? onDisk(path) : null;
  }
}
