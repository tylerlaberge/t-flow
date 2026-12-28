import { stat } from 'node:fs/promises';
import type { WorkRepository } from '../board/work.repository.js';
import { CannotStart } from '../errors/cannot-start.js';
import type { FlowsFile } from '../flows/flows-file.js';
import { FormerState } from '../server/former-state.js';
import type { HomeFolder } from '../server/home-folder.js';
import { StateFolder } from '../server/state-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import type { Clock } from '../system/clock.js';
import type { Commands } from '../system/commands.js';
import { freeId } from '../text/free-id.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import type { BoardMove, Moved, Registering } from '../upgrade/board-move.js';
import { EarlierServer } from '../upgrade/earlier-server.js';
import { FilesFromBefore } from '../upgrade/files-from-before.js';
import { CannotTakeBoard } from '../upgrade/old-board.js';
import { TrustFromBefore } from '../upgrade/trust-from-before.js';
import { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { RegisterRepository, RepositoryRecord } from './register.repository.js';
import type { Repositories } from './repositories.js';
import type { RepositoryOnBoard } from './repository-on-board.js';

/** What came of opening a repository. */
export interface Opened {
  repository: RepositoryOnBoard;
  /** What the developer should be told, a line for each thing. */
  told: string[];
}

/** What opening a repository works with. */
export interface OpeningParts {
  home: HomeFolder;
  commands: Commands;
  repositories: Repositories;
  register: RegisterRepository;
  trusts: TrustRepository;
  boardMove: BoardMove;
  flows: FlowsFile;
  works: Pick<WorkRepository, 'ofRepository'>;
  /** Who keeps the worktrees of a repository, where the settings say they go. */
  worktreesOf(repository: Repository): WorktreeKeeper;
  clock: Clock;
}

/**
 * Opens a repository on the board, as `t-flow start` in it asks. What T-Flow refuses about it is
 * refused before anything is written. Then what an earlier version kept there comes along, and the
 * repository is on the board, trusted if that version was told so.
 */
export class Openings {
  /** What is under way for each repository, one opening after the other. */
  private readonly lines = new Map<string, Promise<unknown>>();

  constructor(private readonly parts: OpeningParts) {}

  /**
   * Opens the repository this folder is in. `withFiles`: what an earlier version read in its checkout,
   * where that was looked at already. It is looked at here otherwise, and settings then do not come
   * along: the server runs on others.
   */
  async open(directory: string, withFiles?: FilesFromBefore): Promise<Opened> {
    const repository = await Repository.open(this.parts.commands, directory);
    const before = this.lines.get(repository.gitFolder) ?? Promise.resolve();
    const opened = before.then(() => this.openNow(repository, withFiles));
    this.lines.set(
      repository.gitFolder,
      opened.catch(() => undefined),
    );
    return opened;
  }

  private async openNow(repository: Repository, withFiles?: FilesFromBefore): Promise<Opened> {
    const { home, flows, repositories } = this.parts;
    const state = new StateFolder(repository.gitFolder);
    const folder = new TFlowFolder(repository.root);
    const known = await repositories.at(repository.gitFolder);
    const notRead = await refuseWhatIsWrong(repository, home, known !== null);

    const files =
      withFiles ??
      (await FilesFromBefore.find(
        folder,
        home,
        known === null && new TrustFromBefore(state).covers(repository.gitFolder),
        false,
      ));
    await files.copy();
    files.addTo(flows, repository.folder);
    await folder.prepare();

    const { onBoard, told } =
      known === null ? await this.add(repository, state) : await this.openAgain(known, repository);
    await Promise.all([onBoard.checkGit(), onBoard.readAnew()]);
    await repositories.lookAt(onBoard);
    return { repository: onBoard, told: [...(notRead ? [notRead] : []), ...files.lines, ...told] };
  }

  private async openAgain(
    known: RepositoryOnBoard,
    repository: Repository,
  ): Promise<{ onBoard: RepositoryOnBoard; told: string[] }> {
    this.parts.repositories.update(known, await this.seenFrom(repository, known));
    if (!(await known.state.hasBoard())) return { onBoard: known, told: [] };
    if (await this.parts.boardMove.finish(known.state, known.record.boardTaken)) {
      return { onBoard: known, told: [] };
    }
    return {
      onBoard: known,
      told: [
        `T-Flow does not read .git/t-flow/t-flow.db: the board of this repository is in ${this.parts.home.name} already`,
      ],
    };
  }

  /** Puts a repository on the board that was not there, with the board it kept itself if it did. */
  private async add(
    repository: Repository,
    state: StateFolder,
  ): Promise<{ onBoard: RepositoryOnBoard; told: string[] }> {
    const place = await this.seenFrom(repository, null);
    const keep = (boardTaken: string | null, mark: string | null) =>
      this.keep(place, boardTaken, mark);
    if (!(await state.hasBoard())) {
      return { onBoard: this.parts.repositories.add(keep(null, null)), told: [] };
    }
    let kept: RepositoryRecord | null = null;
    const registering: Registering = {
      keep: (boardTaken, mark) => {
        kept = keep(boardTaken, mark);
        return kept.id;
      },
    };
    const moved = await this.move(place, registering);
    if (kept === null) throw new Error('A board has moved whose repository was not kept.');
    return { onBoard: this.parts.repositories.add(kept), told: this.tellOf(moved) };
  }

  private async move(repository: Repository, registering: Registering): Promise<Moved> {
    const { boardMove, worktreesOf } = this.parts;
    try {
      return await boardMove.bring(repository, worktreesOf(repository), registering);
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotStart(
        [
          `${STILL_THERE}: ${error instanceof CannotTakeBoard ? why : `it could not be moved: ${why}`}.`,
          '',
          'Nothing of it is lost. T-Flow moves it once that is put right, when you start it here again.',
        ].join('\n'),
      );
    }
  }

  private tellOf({ works, lost }: Moved): string[] {
    const { name } = this.parts.home;
    const pieces = works === 1 ? '1 piece of work' : `${works} pieces of work`;
    const missing = lost === 1 ? '1 attached file was' : `${lost} attached files were`;
    return [
      `Moved the board of this repository from .git/t-flow to ${name}: ${pieces}.`,
      ...(lost === 0 ? [] : [`${missing} lost there before, and so did not come along.`]),
    ];
  }

  /** Keeps the repository in the register, under an id of its own. */
  private keep(
    repository: Repository,
    boardTaken: string | null,
    mark: string | null,
  ): RepositoryRecord {
    const { register, trusts, clock } = this.parts;
    const taken = new Set(register.all().map(({ id }) => id));
    const { root, name, gitFolder, remote } = repository;
    const id = freeId(idFrom(repository.folder), taken);
    const record = { id, root, name, gitFolder, remote, boardTaken };
    register.insert(record);
    if (mark !== null) trusts.keep(id, { gitFolder, mark }, clock.timestamp());
    return record;
  }

  /**
   * The checkout that new work starts from: the one T-Flow was last opened in. It is never one of
   * the worktrees of its own agents, where an agent may run this very command.
   */
  private async seenFrom(
    repository: Repository,
    known: RepositoryOnBoard | null,
  ): Promise<Repository> {
    const { worktreesOf, works } = this.parts;
    const usual = known?.record.root ?? repository.mainCheckout;
    if (usual === null || usual === repository.root || !(await isFolder(usual))) return repository;
    const fromThere = repository.seenFrom(usual);
    const isAnAgents =
      (await worktreesOf(fromThere).isUnder(repository.root)) ||
      (known !== null &&
        works.ofRepository(known.id).some(({ worktree }) => worktree === repository.root));
    return isAnAgents ? fromThere : repository;
  }
}

/** What the developer is told first, whatever kept an old board from moving. */
export const STILL_THERE = 'The board of this repository is still in .git/t-flow, as it was';

/**
 * Everything that keeps T-Flow from opening a repository, looked at before anything is written. Gives
 * what is to be told of a state folder in the checkout.
 */
export async function refuseWhatIsWrong(
  repository: Repository,
  home: HomeFolder,
  isOnBoard: boolean,
): Promise<string | null> {
  const folder = new TFlowFolder(repository.root);
  await home.refuseIn(repository);
  await folder.refuseLinks();
  const earlier = await new EarlierServer(repository).find();
  if (earlier !== null) {
    throw new CannotStart(
      [
        `An earlier version of T-Flow still runs in this repository, at ${earlier.url}.`,
        '',
        'Its board can only be moved once it has stopped. Stop it here, and start T-Flow again:',
        '  t-flow stop',
      ].join('\n'),
    );
  }
  const state = new StateFolder(repository.gitFolder);
  return new FormerState(repository, folder, state, home.name).check(isOnBoard);
}

/** An id that is a word in an address and the name of a folder: the repository's own, mostly. */
function idFrom(folder: string): string {
  const word = folder
    .normalize('NFC')
    .replaceAll(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^[.-]+/, '');
  return word || 'repository';
}

async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}
