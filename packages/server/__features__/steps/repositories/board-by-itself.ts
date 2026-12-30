import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rename, rm, symlink } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Opened } from '../../../src/repositories/openings.js';
import type { RepositoryOnBoard } from '../../../src/repositories/repository-on-board.js';
import type { WorkRecord } from '../../../src/work/work-record.js';
import { workIn } from '../../fakes/kept-work.js';
import { Disk, OpenedBoard } from '../../fakes/opened-board.js';

/** The remote of every repository, unless a scenario says that it has another or none. */
export const SWITCHYARD = 'git@github.com:quietloop/switchyard.git';

/** A piece of work, as it was when a scenario put it on the board. */
export interface KeptWork {
  id: string;
  /** Where its worktree was, by its whole path. */
  worktree: string;
  /** What the file `.git` of that worktree said: which repository it is of. */
  link: string;
}

/**
 * The board of a server, with no server and no agents around it, and a disk with repositories on it. A
 * folder has the name that it has from the one that they are all in: `work/switchyard`. A repository is
 * spoken of by the folder that T-Flow was opened in, wherever it is by now.
 */
export class BoardByItself {
  private made: Promise<Disk> | null = null;
  private opened: Promise<OpenedBoard> | null = null;
  private readonly known = new Map<string, RepositoryOnBoard>();
  private readonly works = new Map<string, KeptWork>();
  private readonly marks = new Map<string, string>();
  private refused: Error | null = null;
  private isUnexpected = false;

  constructor(private readonly world: TFlowWorld) {
    void world.closing.add(() => this.endsAsExpected());
  }

  disk(): Promise<Disk> {
    this.made ??= this.makeDisk();
    return this.made;
  }

  board(): Promise<OpenedBoard> {
    this.opened ??= this.openBoard();
    return this.opened;
  }

  /** Lets go of the board. Whoever asks for it next has it as the next server does. */
  async serverStops(): Promise<void> {
    (await this.board()).close();
    this.opened = null;
  }

  /**
   * The next server, typed in this folder: it opens the repository there before it looks how all others
   * stand. `before`: what is so of the board when it begins.
   */
  async nextServerStartsIn(folder: string, before: (board: OpenedBoard) => void): Promise<void> {
    if (this.opened !== null) throw new Error('The server before it still runs.');
    this.opened = this.openBoard(async (board) => {
      before(board);
      const { repository } = await board.open(await this.path(folder));
      this.known.set(folder, repository);
    });
    await this.opened;
  }

  // The disk

  async path(folder: string): Promise<string> {
    return join((await this.disk()).path, folder);
  }

  /** Words of a scenario, where a folder in curly brackets stands for its whole path. */
  async withPaths(words: string): Promise<string> {
    const { path } = await this.disk();
    return words.replaceAll(/\{(.+?)\}/g, `${path}/$1`);
  }

  async nameOf(path: string): Promise<string> {
    return relative((await this.disk()).path, path);
  }

  async git(folder: string, ...args: string[]): Promise<string> {
    return (await this.disk()).git(await this.path(folder), ...args);
  }

  /** Makes a repository with one commit in this folder. `null`: it has no remote. */
  async makeRepository(folder: string, remote: string | null = SWITCHYARD): Promise<void> {
    const root = await (await this.disk()).repository(folder);
    if (remote !== null) await (await this.disk()).git(root, 'remote', 'add', 'origin', remote);
  }

  async move(from: string, to: string): Promise<void> {
    const place = await this.path(to);
    await mkdir(dirname(place), { recursive: true });
    await rename(await this.path(from), place);
  }

  /** Copies a folder with all that is in it, git's own folder and T-Flow's mark too. */
  async copy(from: string, to: string): Promise<void> {
    await cp(await this.path(from), await this.path(to), { recursive: true });
  }

  /** Puts a link in this place, where nothing is. */
  async link(place: string, target: string): Promise<void> {
    await mkdir(dirname(await this.path(place)), { recursive: true });
    await symlink(await this.path(target), await this.path(place));
  }

  /** Makes a folder with nothing in it. */
  async makeFolder(folder: string): Promise<void> {
    await mkdir(await this.path(folder), { recursive: true });
  }

  async read(file: string): Promise<string> {
    return readFile(await this.path(file), 'utf8');
  }

  async delete(folder: string): Promise<void> {
    await rm(await this.path(folder), { recursive: true });
  }

  /** Whether the disk takes two names for one that differ in the case of their letters alone. */
  async ignoresCase(): Promise<boolean> {
    return existsSync((await this.disk()).path.toUpperCase());
  }

  // The board

  /** Opens T-Flow in this folder. What it refuses, it throws. */
  async open(folder: string): Promise<Opened> {
    const opened = await (await this.board()).open(await this.path(folder));
    this.known.set(folder, opened.repository);
    return opened;
  }

  /** A repository that is on the board, and that the human trusts. */
  async trusted(folder: string, remote?: string | null): Promise<void> {
    await this.makeRepository(folder, remote);
    await this.trustsWhatIsIn(folder);
  }

  /** Puts the repository that lies in this folder on the board, and trusts it. */
  async trustsWhatIsIn(folder: string): Promise<void> {
    const { repository } = await this.open(folder);
    await (await this.board()).answers.trust(repository);
    this.marks.set(folder, await this.read(`${folder}/.git/t-flow/mark`));
  }

  /** The mark that T-Flow left in the repository in this folder when the human trusted it. */
  markBefore(folder: string): string {
    const mark = this.marks.get(folder);
    if (mark === undefined) throw new Error(`The human did not trust a repository in "${folder}".`);
    return mark;
  }

  /** Looks how each repository stands, as a server does every few seconds. */
  async lookAgain(): Promise<void> {
    await (await this.board()).repositories.lookAtAll();
  }

  /** The repository with this id, as the board has it now. */
  async onBoard(id: string): Promise<RepositoryOnBoard> {
    const found = (await this.board()).repositories.find(id);
    if (!found) throw new Error(`There is no repository "${id}" on the board.`);
    return found;
  }

  /** The repository that T-Flow found when it was opened in this folder. */
  openedIn(folder: string): RepositoryOnBoard {
    const found = this.known.get(folder);
    if (!found) throw new Error(`No step before this one opens T-Flow in "${folder}".`);
    return found;
  }

  /** Puts work on the board that is of the repository in this folder, with a worktree of its own. */
  async addWork(
    folder: string,
    title: string,
    unusual: Partial<WorkRecord> = {},
  ): Promise<KeptWork> {
    return this.addWorkIn(this.openedIn(folder), title, unusual);
  }

  async addWorkIn(
    repository: RepositoryOnBoard | undefined,
    title: string,
    unusual: Partial<WorkRecord> = {},
  ): Promise<KeptWork> {
    if (!repository) throw new Error('There is no such repository on the board.');
    const { id, worktree } = await workIn(await this.board(), repository, title, unusual);
    return this.keep(title, { id, worktree });
  }

  /** Has the board say that the worktree of a piece of work is in another folder than it was made in. */
  async saysWorktreeIsIn(title: string, folder: string): Promise<void> {
    const { id } = this.workBefore(title);
    const worktree = await this.path(folder);
    (await this.board()).works.keepWorktree(id, worktree);
    await this.keep(title, { id, worktree });
  }

  /** Has the board say that the worktree of a piece of work was in a folder where nothing is. */
  async saysWorktreeWasIn(id: string, folder: string): Promise<void> {
    (await this.board()).works.keepWorktree(id, await this.path(folder));
  }

  /** Deletes the worktree of a piece of work, wherever the board says that it is. */
  async deleteWorktreeOf(title: string): Promise<void> {
    const { worktree } = await this.workNow(title);
    if (worktree === null) throw new Error(`The work "${title}" has no worktree.`);
    await rm(worktree, { recursive: true });
  }

  /** Remembers a piece of work by its title, as it is now. */
  async keep(title: string, { id, worktree }: Omit<KeptWork, 'link'>): Promise<KeptWork> {
    const work = { id, worktree, link: await readFile(join(worktree, '.git'), 'utf8') };
    this.works.set(title, work);
    return work;
  }

  /** A piece of work as it was when a scenario put it on the board. */
  workBefore(title: string): KeptWork {
    const work = this.works.get(title);
    if (!work) throw new Error(`No step before this one speaks of the work "${title}".`);
    return work;
  }

  async workNow(title: string): Promise<WorkRecord> {
    const work = (await this.board()).works.find(this.workBefore(title).id);
    if (!work) throw new Error(`The work "${title}" is not on the board any more.`);
    return work;
  }

  // What is refused

  /** Tries something that T-Flow may refuse. That it does is kept for the step that says so. */
  async tries(something: () => Promise<unknown>): Promise<void> {
    this.endsAsExpected();
    this.refused = null;
    try {
      await something();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.refused = error;
      this.isUnexpected = true;
    }
  }

  /** Why the last thing was refused. */
  get refusal(): Error {
    if (this.refused === null) throw new Error('Nothing was refused.');
    this.isUnexpected = false;
    return this.refused;
  }

  /** Throws the refusal that no step has asked about, if there is one. */
  private endsAsExpected(): void {
    if (this.isUnexpected) throw this.refused;
  }

  private async makeDisk(): Promise<Disk> {
    const disk = await Disk.make();
    await this.world.closing.add(() => disk.remove());
    return disk;
  }

  private async openBoard(
    before: (board: OpenedBoard) => Promise<void> = async () => {},
  ): Promise<OpenedBoard> {
    const board = await OpenedBoard.in(await this.disk());
    await this.world.closing.add(async () => {
      if ((await this.opened) === board) board.close();
    });
    await before(board);
    await board.follow();
    return board;
  }
}
