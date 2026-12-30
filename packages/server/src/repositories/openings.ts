import type { WorkRepository } from '../board/work.repository.js';
import { CannotStart } from '../errors/cannot-start.js';
import type { HomeFolder } from '../server/home-folder.js';
import { StateFolder } from '../server/state-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import type { Commands } from '../system/commands.js';
import type { InTurn } from '../system/in-turn.js';
import { isFolder } from '../system/what-is-there.js';
import { asDisksSeeIt, freeId } from '../text/free-id.js';
import { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { Offers } from './offers.js';
import type { RegisterRepository } from './register.repository.js';
import type { Repositories } from './repositories.js';
import type { RepositoryOnBoard } from './repository-on-board.js';
import { UnreadFiles } from './unread-files.js';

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
  works: Pick<WorkRepository, 'ofRepository'>;
  /** Who keeps the worktrees of a repository, where the settings say they go. */
  worktreesOf(repository: Repository): WorktreeKeeper;
  offers: Pick<Offers, 'isBlank'>;
  /** Nothing else is done at the place of a repository while it is opened. */
  inTurn: InTurn;
}

/**
 * Opens a repository on the board, as `t-flow start` in it asks. What T-Flow refuses about it is
 * refused before anything is written.
 */
export class Openings {
  constructor(private readonly parts: OpeningParts) {}

  /** Opens the repository this folder is in. */
  async open(directory: string): Promise<Opened> {
    const { commands, inTurn } = this.parts;
    const repository = await Repository.open(commands, directory);
    return inTurn.do(repository.gitFolder, () => this.openNow(repository)).catch(couldNotOpen);
  }

  private async openNow(repository: Repository): Promise<Opened> {
    const { home, repositories } = this.parts;
    const folder = new TFlowFolder(repository.root);
    const { known, takenForNew } = await this.knownAt(repository);
    const wasIn = known?.record.gitFolder ?? null;
    await refuseWhatIsWrong(repository, home);
    if (takenForNew !== null) repositories.forget(takenForNew);

    const told = await new UnreadFiles(folder, home).lines();
    await folder.prepare();

    const onBoard =
      known === null ? await this.add(repository) : await this.openAgain(known, repository, wasIn);
    await Promise.all([onBoard.checkGit(), onBoard.readAnew()]);
    await repositories.lookAt(onBoard);
    return { repository: onBoard, told };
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

  private async openAgain(
    known: RepositoryOnBoard,
    repository: Repository,
    wasIn: string | null,
  ): Promise<RepositoryOnBoard> {
    const place = await this.seenFrom(repository, known);
    if (known.record.gitFolder !== wasIn) {
      // The human has said meanwhile that it is somewhere else.
      throw new CannotStart(`${known.record.name} is in ${known.record.root} now. Try again.`);
    }
    this.parts.repositories.update(known, place);
    return known;
  }

  /** Puts a repository on the board that was not there. */
  private async add(repository: Repository): Promise<RepositoryOnBoard> {
    const { repositories, register } = this.parts;
    const { folder, root, name, gitFolder, remote } = await this.seenFrom(repository, null);
    const record = { id: this.freeIdFor(folder), root, name, gitFolder, remote };
    register.insert(record);
    return repositories.add(record);
  }

  /** An id for a repository that is new. It names a folder as well, of files that its agents alone may read. */
  private freeIdFor(folder: string): string {
    const taken = this.parts.register.all().map((known) => known.id);
    return freeId(idFrom(folder), taken, asDisksSeeIt);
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

/** Everything that keeps T-Flow from opening a repository, looked at before anything is written. */
export async function refuseWhatIsWrong(repository: Repository, home: HomeFolder): Promise<void> {
  await home.refuseIn(repository);
  await new TFlowFolder(repository.root).refuseLinks();
  await new StateFolder(repository.gitFolder).refuseLinks();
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
