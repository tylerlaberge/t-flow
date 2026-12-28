import { randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync } from 'node:fs';
import { chmod, lstat, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { FileStore } from '../attachments/file-store.js';
import type { BoardToCheck, RegisterRepository } from '../repositories/register.repository.js';
import type { HomeFolder } from '../server/home-folder.js';
import { StateFolder } from '../server/state-folder.js';
import { Database } from '../store/database.js';
import { MIGRATIONS, MIGRATIONS_OF_ONE_REPOSITORY } from '../store/migrations/index.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import {
  ArrivingBoard,
  type ArrivingFile,
  clashes,
  digestOfRows,
  takeIn,
} from './arriving-board.js';
import { CannotTakeBoard, OldBoard } from './old-board.js';
import { OldFiles } from './old-files.js';

/** What came with a board. */
export interface Moved {
  /** The id the repository has on the board. */
  repository: string;
  /** How many pieces of work. */
  works: number;
  /** Attached files that were lost before, so that there was nothing to bring. */
  lost: number;
}

/** What is decided for the repository in the moment its board is taken in, and saved with that. */
export interface Registering {
  /**
   * Keeps the repository, with the digest of the board that comes with it. Gives its id. `mark`: the
   * human trusted the copy of it that this mark was left in.
   */
  keep(boardTaken: string, mark: string | null): string;
}

/** An id of the board that arrives was taken in the meantime, by another that came before it. */
class IdsAreTaken extends Error {}

/**
 * Moves the board that a repository kept itself to the one board: its work, their transcripts and
 * handoffs, and every attached file. It comes whole or not at all, whenever this is cut off.
 *
 * Everything is put together beside the board first, while the server goes on. Then the files are put
 * in their places, and all rows are taken in by one transaction, which is the moment it has moved.
 * What is there now is read back and held against what was to come. Only then is the old board
 * deleted, which nobody could open since the first look at it.
 */
export class BoardMove {
  constructor(
    private readonly home: HomeFolder,
    private readonly board: Database,
    private readonly files: FileStore,
    private readonly register: RegisterRepository,
    private readonly ids: IdGenerator,
  ) {}

  /**
   * Puts right what a move left that was cut off, before the board is used. What was put together
   * goes. A board that was taken in and not read back yet is read back now.
   */
  async putRight(): Promise<void> {
    await rm(this.home.arriving, { recursive: true, force: true });
    for (const { id, check } of this.register.toCheck()) await this.readBack(id, check);
  }

  async bring(
    repository: Repository,
    worktrees: WorktreeKeeper,
    registering: Registering,
  ): Promise<Moved> {
    const old = await OldBoard.hold(new StateFolder(repository.gitFolder));
    const beside = join(this.home.arriving, randomBytes(8).toString('hex'));
    let moved: Moved;
    try {
      await mkdir(beside, { recursive: true, mode: 0o700 });
      await chmod(this.home.arriving, 0o700);
      moved = await this.move(old, beside, repository, worktrees, registering);
    } catch (error) {
      old.release();
      throw error;
    } finally {
      await rm(beside, { recursive: true, force: true });
    }
    // It has moved, whatever becomes of what is left there: that is cleared away at the next start.
    await old.delete().catch(() => old.release());
    return moved;
  }

  /**
   * Deletes what is left of an old board, where it is the very one that has moved: a move was cut off
   * after its last moment. Gives false for another one, which an earlier version made since.
   */
  async finish(folder: StateFolder, boardTaken: string | null): Promise<boolean> {
    if (boardTaken === null) return false;
    let old: OldBoard;
    try {
      old = await OldBoard.hold(folder);
    } catch (error) {
      if (error instanceof CannotTakeBoard) return false;
      throw error;
    }
    if (old.digest !== boardTaken) {
      old.release();
      return false;
    }
    await old.delete().catch(() => old.release());
    return true;
  }

  private async move(
    old: OldBoard,
    beside: string,
    repository: Repository,
    worktrees: WorktreeKeeper,
    registering: Registering,
  ): Promise<Moved> {
    const copy = join(beside, 'old.db');
    old.copyTo(copy);
    await chmod(copy, 0o600);
    const from = new Database(copy);
    try {
      const problems = from.problems();
      if (problems.length > 0) throw new CannotTakeBoard(`its file is damaged: ${problems[0]}`);
      from.migrate(MIGRATIONS_OF_ONE_REPOSITORY);
      const isTrusted =
        from.first('SELECT 1 FROM trust WHERE git_folder = ?', repository.gitFolder) !== undefined;
      const mark = isTrusted ? await old.folder.leaveMark() : null;
      const worktreeOf = await this.worktreesOf(repository, worktrees);
      const register = () => registering.keep(old.digest, mark);
      const isHereAlready = from
        .all('SELECT id FROM work')
        .some(({ id }) => this.board.first('SELECT 1 FROM work WHERE id = ?', String(id)));
      // A folder that was copied whole, git's own included, has a board with the same ids.
      for (const newIds of isHereAlready ? [this.ids] : [null, this.ids]) {
        const arriving = join(beside, `arriving-${newIds === null ? 'as-is' : 'anew'}`);
        try {
          return await this.takeOver(from, old, arriving, newIds, worktreeOf, register);
        } catch (error) {
          if (!(error instanceof IdsAreTaken) || newIds !== null) throw error;
        }
      }
      throw new Error('A board with new ids clashed with the one there is.');
    } finally {
      from.close();
    }
  }

  private async takeOver(
    from: Database,
    old: OldBoard,
    beside: string,
    newIds: IdGenerator | null,
    worktreeOf: (worktree: string, branch: string) => Promise<string | null>,
    register: () => string,
  ): Promise<Moved> {
    await mkdir(beside, { mode: 0o700 });
    const rows = join(beside, 'rows.db');
    const arriving = new Database(rows);
    let digest: string;
    let board: ArrivingBoard;
    const files: ArrivingFile[] = [];
    try {
      arriving.migrate(MIGRATIONS);
      board = new ArrivingBoard(from, arriving, newIds);
      await board.make(worktreeOf);
      digest = await digestOfRows(arriving, null);
      const kept = new OldFiles(old.folder.files);
      for (const file of board.files) {
        if (await kept.copy(file.was, file.name, this.placeIn(beside, file))) files.push(file);
      }
    } finally {
      arriving.close();
    }
    const check = { rows: digest, files: files.map(({ id, name }) => ({ id, name })) };
    const repository = this.takeInAtOnce(rows, beside, check, register);
    if (!(await this.readBack(repository, check))) {
      throw new CannotTakeBoard('what arrived was not the same as what was there');
    }
    return { repository, works: board.works, lost: board.files.length - files.length };
  }

  /** The moment it moves. Nothing else happens in the server while this runs. */
  private takeInAtOnce(
    rows: string,
    beside: string,
    check: BoardToCheck,
    register: () => string,
  ): string {
    const inPlace: string[] = [];
    try {
      return this.board.takingFrom(rows, () => {
        if (clashes(this.board)) throw new IdsAreTaken();
        mkdirSync(this.home.files, { recursive: true, mode: 0o700 });
        for (const { id } of check.files) {
          const place = join(this.home.files, id);
          // Nothing on the board has this id, so what may be there is of a move that was cut off.
          if (existsSync(place)) rmSync(place, { recursive: true });
          renameSync(join(beside, 'files', id), place);
          inPlace.push(place);
          syncFolder(place);
        }
        syncFolder(this.home.files);
        const repository = register();
        takeIn(this.board, repository);
        this.register.noteCheck(repository, check);
        return repository;
      });
    } catch (error) {
      for (const place of inPlace) rmSync(place, { recursive: true, force: true });
      throw error;
    }
  }

  /**
   * Reads what was taken in from the disk anew, through a connection of its own, and holds it against
   * what was to come. False: it is not the same, and is gone again. The old board stays then.
   */
  private async readBack(repository: string, { rows, files }: BoardToCheck): Promise<boolean> {
    const there = await Promise.all(
      files.map(async ({ id, name }) => {
        const found = await lstat(this.files.path(id, name)).catch(() => null);
        return found?.isFile() ?? false;
      }),
    );
    const again = new Database(this.home.database, { readOnly: true });
    const found = await digestOfRows(again, repository).finally(() => again.close());
    if (there.every(Boolean) && found === rows) {
      this.register.noteCheck(repository, null);
      return true;
    }
    this.register.forget(repository);
    await Promise.all(files.map(({ id }) => this.files.discard(id)));
    return false;
  }

  /**
   * Says which worktrees are the repository's own. A row may name any path, and an agent would run
   * there. One of T-Flow's is on git's list, and has the branch of its work or is where they all go. A
   * worktree that is gone keeps its name, if it was where they go: nothing can run in it.
   */
  private async worktreesOf(repository: Repository, worktrees: WorktreeKeeper) {
    const listed = await repository.worktrees();
    return async (worktree: string, branch: string): Promise<string | null> => {
      const [isUnder, fate] = await Promise.all([
        worktrees.isUnder(worktree),
        worktrees.fateOf(worktree),
      ]);
      if (fate === 'gone') return isUnder ? worktree : null;
      if (fate === 'not-ours') return null;
      const hasItsBranch = listed.some(
        (one) => basename(one.path) === basename(worktree) && one.branch === branch,
      );
      return isUnder || hasItsBranch ? worktree : null;
    };
  }

  private placeIn(beside: string, { id, name }: ArrivingFile): string {
    return join(beside, 'files', id, basename(name) || 'file');
  }
}

/** Has the names in a folder written to the disk itself. */
function syncFolder(path: string): void {
  const folder = openSync(path, 'r');
  try {
    fsyncSync(folder);
  } finally {
    closeSync(folder);
  }
}
