import type { WorkRepository } from '../board/work.repository.js';
import { CannotStart } from '../errors/cannot-start.js';
import type { FlowsFile } from '../flows/flows-file.js';
import { FormerState } from '../server/former-state.js';
import type { HomeFolder } from '../server/home-folder.js';
import { StateFolder } from '../server/state-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import type { Clock } from '../system/clock.js';
import type { Commands } from '../system/commands.js';
import type { InTurn } from '../system/in-turn.js';
import { isFolder } from '../system/what-is-there.js';
import { asDisksSeeIt, freeId } from '../text/free-id.js';
import { inOneLine } from '../text/in-one-line.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import type { BoardMove, Moved, Registering } from '../upgrade/board-move.js';
import { toldOf } from '../upgrade/cannot-take-board.js';
import { EarlierServer } from '../upgrade/earlier-server.js';
import { FilesFromBefore } from '../upgrade/files-from-before.js';
import { TrustFromBefore } from '../upgrade/trust-from-before.js';
import { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { Offers } from './offers.js';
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
  offers: Pick<Offers, 'isBlank'>;
  /** Nothing else is done at the place of a repository while it is opened. */
  inTurn: InTurn;
  clock: Clock;
}

/**
 * Opens a repository on the board, as `t-flow start` in it asks. What T-Flow refuses about it is
 * refused before anything is written. Then what an earlier version kept there comes along, and the
 * repository is on the board, trusted if that version was told so.
 */
export class Openings {
  /** The ids of repositories whose boards are on their way: no other gets one of them. */
  private readonly promised = new Set<string>();

  constructor(private readonly parts: OpeningParts) {}

  /**
   * Opens the repository this folder is in. `withFiles`: what an earlier version read in its checkout,
   * where that was looked at already. It is looked at here otherwise, and settings then do not come
   * along: the server runs on others.
   */
  async open(directory: string, withFiles?: FilesFromBefore): Promise<Opened> {
    const { commands, inTurn } = this.parts;
    const repository = await Repository.open(commands, directory);
    return inTurn
      .do(repository.gitFolder, () => this.openNow(repository, withFiles))
      .catch(couldNotOpen);
  }

  private async openNow(repository: Repository, withFiles?: FilesFromBefore): Promise<Opened> {
    const { home, commands, flows, repositories } = this.parts;
    const state = new StateFolder(repository.gitFolder);
    const folder = new TFlowFolder(repository.root);
    const { known, takenForNew } = await this.knownAt(repository);
    const wasIn = known?.record.gitFolder ?? null;
    const notRead = await refuseWhatIsWrong(repository, home, commands, known !== null);
    if (takenForNew !== null) repositories.forget(takenForNew);

    const files =
      withFiles ??
      (await FilesFromBefore.find(
        folder,
        home,
        known === null && (await this.wasTrusted(repository)),
        false,
      ));
    await files.copy();
    files.addTo(flows, repository);
    await folder.prepare();

    const { onBoard, told } =
      known === null
        ? await this.add(repository, state)
        : await this.openAgain(known, repository, wasIn);
    await Promise.all([onBoard.checkGit(), onBoard.readAnew()]);
    await repositories.lookAt(onBoard);
    return { repository: onBoard, told: [...(notRead ? [notRead] : []), ...files.lines, ...told] };
  }

  /**
   * The repository of the board that this is, be it at its place or moved here. `null`: it is new to the
   * board. `takenForNew`: one that the board has at this place and that is none of its own, since it has
   * nothing yet and this is the one that was moved.
   */
  private async knownAt({ gitFolder }: Repository): Promise<{
    known: RepositoryOnBoard | null;
    takenForNew: RepositoryOnBoard | null;
  }> {
    const { repositories, offers } = this.parts;
    const moved = await repositories.movedTo(gitFolder);
    const there = await repositories.at(gitFolder);
    if (moved === null || there === null || moved === there) {
      return { known: moved ?? there, takenForNew: null };
    }
    if (!offers.isBlank(there)) return { known: there, takenForNew: null };
    return { known: moved, takenForNew: there };
  }

  private wasTrusted(repository: Repository): Promise<boolean> {
    const state = new StateFolder(repository.gitFolder);
    return new TrustFromBefore(state, this.parts.commands).covers(repository);
  }

  private async openAgain(
    known: RepositoryOnBoard,
    repository: Repository,
    wasIn: string | null,
  ): Promise<{ onBoard: RepositoryOnBoard; told: string[] }> {
    const place = await this.seenFrom(repository, known);
    if (known.record.gitFolder !== wasIn) {
      // The human has said meanwhile that it is somewhere else.
      throw new CannotStart(`${known.record.name} is in ${known.record.root} now. Try again.`);
    }
    this.parts.repositories.update(known, place);
    if (!(await known.state.hasBoard())) return { onBoard: known, told: [] };
    if (await this.parts.boardMove.finish(known.state, known.record.boardTaken)) {
      return { onBoard: known, told: [] };
    }
    return {
      onBoard: known,
      told: [
        `T-Flow does not read .git/t-flow/t-flow.db: the board of this repository is in ${this.parts.home.name} already`,
        'That is the board of an earlier version of T-Flow. Work that was added with it since the move is only there.',
      ],
    };
  }

  /** Puts a repository on the board that was not there, with the board it kept itself if it did. */
  private async add(
    repository: Repository,
    state: StateFolder,
  ): Promise<{ onBoard: RepositoryOnBoard; told: string[] }> {
    const place = await this.seenFrom(repository, null);
    const hasBoard = await state.hasBoard();
    const id = this.freeIdFor(place);
    if (!hasBoard) {
      return { onBoard: this.parts.repositories.add(this.keep(id, place, null, null)), told: [] };
    }
    let kept: RepositoryRecord | null = null;
    const registering: Registering = {
      id,
      keep: (boardTaken, mark) => {
        kept = this.keep(id, place, boardTaken, mark);
      },
    };
    this.promised.add(id);
    try {
      const moved = await this.move(place, registering);
      if (kept === null) throw new Error('A board has moved whose repository was not kept.');
      return { onBoard: this.parts.repositories.add(kept), told: this.tellOf(moved) };
    } finally {
      this.promised.delete(id);
    }
  }

  /** An id for a repository that is new. It names a folder as well, of files that its agents alone may read. */
  private freeIdFor(repository: Repository): string {
    const taken = [...this.parts.register.all().map((known) => known.id), ...this.promised];
    return freeId(idFrom(repository.folder), taken, asDisksSeeIt);
  }

  private async move(repository: Repository, registering: Registering): Promise<Moved> {
    const { boardMove, worktreesOf } = this.parts;
    try {
      return await boardMove.bring(repository, worktreesOf(repository), registering);
    } catch (error) {
      throw toldOf(error);
    }
  }

  private tellOf({ works, lost, withoutWorktree }: Moved): string[] {
    const { name } = this.parts.home;
    const pieces = (count: number) => (count === 1 ? '1 piece of work' : `${count} pieces of work`);
    const missing = lost === 1 ? '1 attached file was' : `${lost} attached files were`;
    const theirs = withoutWorktree.length === 1 ? 'it had' : 'they had';
    const names = withoutWorktree.map((title) => `"${inOneLine(title)}"`).join(', ');
    return [
      `Moved the board of this repository from .git/t-flow to ${name}: ${pieces(works)}.`,
      ...(lost === 0 ? [] : [`${missing} lost there before, and so did not come along.`]),
      ...(withoutWorktree.length === 0
        ? []
        : [
            `${pieces(withoutWorktree.length)} came without the worktree ${theirs}, since what is there is not theirs: ${names}.`,
          ]),
    ];
  }

  /** Keeps the repository in the register. */
  private keep(
    id: string,
    repository: Repository,
    boardTaken: string | null,
    mark: string | null,
  ): RepositoryRecord {
    const { register, trusts, clock } = this.parts;
    const { root, name, gitFolder, remote } = repository;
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
    const isAtItsPlace = known?.record.gitFolder === repository.gitFolder;
    const usual = isAtItsPlace ? known.record.root : repository.mainCheckout;
    if (usual === null || usual === repository.root || !(await isFolder(usual))) return repository;
    const fromThere = repository.seenFrom(usual);
    // A folder whose `.git` leads into this repository is none of its checkouts, unless git says so.
    if (!(await repository.isListed())) return fromThere;
    const isAnAgents =
      (await worktreesOf(fromThere).isUnder(repository.root)) ||
      (known !== null &&
        works.ofRepository(known.id).some(({ worktree }) => worktree === repository.root));
    return isAnAgents ? fromThere : repository;
  }
}

/**
 * Everything that keeps T-Flow from opening a repository, looked at before anything is written. Gives
 * what is to be told of a state folder in the checkout.
 */
export async function refuseWhatIsWrong(
  repository: Repository,
  home: HomeFolder,
  commands: Commands,
  isOnBoard: boolean,
): Promise<string | null> {
  const folder = new TFlowFolder(repository.root);
  const state = new StateFolder(repository.gitFolder);
  await home.refuseIn(repository);
  await folder.refuseLinks();
  await state.refuseLinks();
  const earlier = await new EarlierServer(repository, home, commands).find();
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
  return new FormerState(repository, folder, state, home.name).check(isOnBoard);
}

/** A folder's name may be longer, and has to have room for a number after it. */
const MOST_LETTERS = 60;

/** An id that is a word in an address and the name of a folder: the repository's own, mostly. */
function idFrom(folder: string): string {
  const word = folder
    .normalize('NFC')
    .replaceAll(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^[.-]+/, '');
  return word.slice(0, MOST_LETTERS) || 'repository';
}

/** An error of the disk is told as why the repository was not opened, and by whom it was not. */
export function couldNotOpen(error: unknown): never {
  if (error instanceof CannotStart || !(error instanceof Error)) throw error;
  throw new CannotStart(`T-Flow could not open this repository: ${error.message}`, {
    cause: error,
  });
}
