import { randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync } from 'node:fs';
import { chmod, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { FileStore } from '../attachments/file-store.js';
import type { BoardToCheck, RegisterRepository } from '../repositories/register.repository.js';
import type { HomeFolder } from '../server/home-folder.js';
import { StateFolder } from '../server/state-folder.js';
import { Database } from '../store/database.js';
import { MIGRATIONS, MIGRATIONS_OF_ONE_REPOSITORY } from '../store/migrations/index.js';
import type { Clock } from '../system/clock.js';
import type { Commands } from '../system/commands.js';
import type { IdGenerator } from '../system/id-generator.js';
import { inTimeOr } from '../system/in-time.js';
import type { Log } from '../system/log.js';
import { isThere } from '../system/what-is-there.js';
import { inOneLine } from '../text/in-one-line.js';
import { onDisk } from '../workspace/on-disk.js';
import type { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import {
  type Arrival,
  ArrivingBoard,
  type ArrivingFile,
  clashes,
  digestOfRows,
  takeIn,
  type WorktreeCheck,
} from './arriving-board.js';
import { CannotTakeBoard } from './cannot-take-board.js';
import { lookFirst } from './first-look.js';
import { OldBoard } from './old-board.js';
import { OldFiles } from './old-files.js';
import { refuseIfNotOurs } from './old-schema.js';
import { rehearse } from './rehearsal.js';

/** What came with a board. */
export interface Moved {
  /** The id the repository has on the board. */
  repository: string;
  /** How many pieces of work. */
  works: number;
  /** Attached files that were lost before, so that there was nothing to bring. */
  lost: number;
  /** The names of the work that had a worktree, and came without it. */
  withoutWorktree: string[];
}

/** What is decided for the repository in the moment its board is taken in, and saved with that. */
export interface Registering {
  /** The id it gets, which no other repository can get meanwhile. */
  readonly id: string;
  /**
   * Keeps the repository, with the digest of the board that comes with it. `mark`: the human trusted the
   * copy of it that this mark was left in.
   */
  keep(boardTaken: string, mark: string | null): void;
}

/** How long the disk of an old board gets to say that it is there. */
const SEEN_WITHIN_MS = 2_000;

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
    private readonly commands: Commands,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly log: Log,
  ) {}

  /**
   * Puts right what a move left that was cut off, before the board is used. What was put together
   * goes. A board that was taken in and not read back yet is read back now. One that is not whole goes
   * as well, to move once more, but only where the old one is seen to be. Else this may be all there is
   * of it: it stays, and so does the old one, should that be there again some day.
   */
  async putRight(): Promise<void> {
    await rm(this.home.arriving, { recursive: true, force: true });
    const gitFolders = new Map(this.register.all().map(({ id, gitFolder }) => [id, gitFolder]));
    for (const { id, check } of this.register.toCheck()) {
      const old = new StateFolder(gitFolders.get(id) ?? '');
      if (await this.isWhole(id, check)) {
        this.register.noteCheck(id, null);
        continue;
      }
      const isSeen = old.hasBoard().catch(() => false);
      if (await inTimeOr(isSeen, SEEN_WITHIN_MS, false)) {
        await this.takeOut(id, check);
        continue;
      }
      this.register.keepBesideOld(id);
      this.log.error(
        `Not all of the board of ${id} arrived, and the old one cannot be seen now.`,
        id,
      );
    }
  }

  async bring(
    repository: Repository,
    worktrees: WorktreeKeeper,
    registering: Registering,
  ): Promise<Moved> {
    const folder = new StateFolder(repository.gitFolder);
    await folder.refuseLinks();
    await lookFirst(this.commands, folder);
    const old = await OldBoard.hold(folder);
    const beside = join(this.home.arriving, randomBytes(8).toString('hex'));
    let moved: Moved;
    try {
      await mkdir(beside, { recursive: true, mode: 0o700 });
      await chmod(this.home.arriving, 0o700);
      moved = await this.move(old, beside, repository, worktrees, registering);
    } catch (error) {
      await old.release();
      throw error;
    } finally {
      await rm(beside, { recursive: true, force: true });
    }
    // It has moved, whatever becomes of what is left there: that is cleared away at the next start.
    await old.delete().catch(() => undefined);
    return moved;
  }

  /**
   * Deletes what is left of an old board, where it is the very one that has moved: a move was cut off
   * after its last moment. Gives false for another one, which an earlier version made since.
   */
  async finish(folder: StateFolder, boardTaken: string | null): Promise<boolean> {
    if (boardTaken === null || !(await OldBoard.is(folder, boardTaken))) return false;
    let old: OldBoard;
    try {
      old = await OldBoard.hold(folder);
    } catch (error) {
      if (error instanceof CannotTakeBoard) return false;
      throw error;
    }
    if (old.digest !== boardTaken) {
      await old.release();
      return false;
    }
    await old.delete().catch(() => undefined);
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
    await old.copyTo(copy);
    const from = new Database(copy);
    try {
      // The first look was at a file that nobody held yet.
      refuseIfNotOurs(from);
      from.migrate(MIGRATIONS_OF_ONE_REPOSITORY);
      const isTrusted =
        from.first('SELECT 1 FROM trust WHERE git_folder = ?', repository.gitFolder) !== undefined;
      const mark = isTrusted ? await old.folder.leaveMark() : null;
      const isOwn = await this.worktreesOf(repository, worktrees);
      const register = () => {
        registering.keep(old.digest, mark);
        return registering.id;
      };
      const isHereAlready = from
        .all('SELECT id FROM work')
        .some(({ id }) => this.board.first('SELECT 1 FROM work WHERE id = ?', String(id)));
      // A folder that was copied whole, git's own included, has a board with the same ids.
      for (const newIds of isHereAlready ? [this.ids] : [null, this.ids]) {
        const arriving = join(beside, `arriving-${newIds === null ? 'as-is' : 'anew'}`);
        try {
          const arrival = {
            newIds,
            now: this.clock.timestamp(),
            isOwn,
            placeOf: ({ id, name }: Pick<ArrivingFile, 'id' | 'name'>) =>
              this.files.pathFor(registering.id, id, name),
          };
          return await this.takeOver(from, old, arriving, arrival, register);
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
    arrival: Arrival,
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
      board = new ArrivingBoard(from, arriving, arrival);
      await board.make();
      digest = await digestOfRows(arriving, null);
      const kept = new OldFiles(old.folder.files);
      for (const file of board.files) {
        if (await kept.copy(file.was, file.name, this.placeIn(beside, file))) files.push(file);
      }
    } finally {
      arriving.close();
    }
    const toCome = { rows: digest, files: files.map(({ id, name }) => ({ id, name })) };
    const { repository, check } = this.takeInAtOnce(rows, beside, toCome, register);
    if (!(await this.isWhole(repository, check))) {
      await this.takeOut(repository, check);
      throw new CannotTakeBoard('what arrived was not the same as what was there');
    }
    this.register.noteCheck(repository, null);
    // Now that they are kept, they are put where agents were just told that they are.
    for (const { id, name, isGiven } of files) {
      if (isGiven) this.files.pathFor(repository, id, name);
    }
    const { works, withoutWorktree } = board;
    return { repository, works, lost: board.files.length - files.length, withoutWorktree };
  }

  /** The moment it moves. Nothing else happens in the server while this runs. */
  private takeInAtOnce(
    rows: string,
    beside: string,
    toCome: Omit<BoardToCheck, 'spent'>,
    register: () => string,
  ): { repository: string; check: BoardToCheck } {
    const inPlace: string[] = [];
    try {
      return this.board.takingFrom(rows, () => {
        if (clashes(this.board)) throw new IdsAreTaken();
        mkdirSync(this.home.files, { recursive: true, mode: 0o700 });
        for (const { id } of toCome.files) {
          const place = join(this.home.files, id);
          // Nothing on the board has this id, so what may be there is of a move that was cut off.
          if (existsSync(place)) rmSync(place, { recursive: true });
          renameSync(join(beside, 'files', id), place);
          inPlace.push(place);
          syncFolder(place);
        }
        syncFolder(this.home.files);
        const repository = register();
        const check = { ...toCome, spent: takeIn(this.board, repository) };
        this.register.noteCheck(repository, check);
        this.refuseUnreadable(repository);
        return { repository, check };
      });
    } catch (error) {
      for (const place of inPlace) rmSync(place, { recursive: true, force: true });
      throw error;
    }
  }

  /** Reads the one board with this in it, as the server is about to, for as long as nothing is saved. */
  private refuseUnreadable(repository: string): void {
    const all = this.register.all().map(({ id }) => id);
    try {
      rehearse(this.board, repository, all);
    } catch (error) {
      if (error instanceof CannotTakeBoard) throw error;
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotTakeBoard(`your board could not be read with it: ${inOneLine(why)}`);
    }
  }

  /**
   * Reads what was taken in from the disk anew, through a connection of its own, and holds it against
   * what was to come.
   */
  private async isWhole(repository: string, { rows, files }: BoardToCheck): Promise<boolean> {
    const there = await Promise.all(
      files.map(({ id, name }) => isThere(this.files.path(id, name))),
    );
    const again = new Database(this.home.database, { readOnly: true });
    const found = await digestOfRows(again, repository).finally(() => again.close());
    return there.every(Boolean) && found === rows;
  }

  /** Takes out again what was taken in, as if it had never come. The old board is where it was. */
  private async takeOut(repository: string, check: BoardToCheck): Promise<void> {
    this.register.forget(repository, check);
    await Promise.all(check.files.map(({ id }) => this.files.discard(id)));
  }

  /**
   * Says which worktrees are the repository's own. A row may name any path, and an agent would run
   * there. One of the repository's is on git's list, or where T-Flow has them all go. The settings may
   * have had them go elsewhere before, and an agent may have any branch checked out in its own. One
   * that was deleted is on that list as well, and keeps its name: nothing can run in it.
   */
  private async worktreesOf(
    repository: Repository,
    worktrees: WorktreeKeeper,
  ): Promise<WorktreeCheck> {
    const listed = await Promise.all(
      (await repository.worktrees()).map(({ path }) => onDisk(path)),
    );
    const onList = new Set(listed);
    return async (worktree) => {
      const [place, isUnder] = await Promise.all([onDisk(worktree), worktrees.isUnder(worktree)]);
      if (!isUnder && !onList.has(place)) return false;
      return (await worktrees.fateOf(worktree)) !== 'not-ours';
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
