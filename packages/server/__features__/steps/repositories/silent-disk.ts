import { rename } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { vi } from 'vitest';
import { BoardPermit } from '../../../src/repositories/board-permit.js';
import type { RepositoryOnBoard } from '../../../src/repositories/repository-on-board.js';
import { GitTookTooLong } from '../../../src/workspace/git.js';
import type { OpenedBoard } from '../../fakes/opened-board.js';
import { BoardByItself } from './board-by-itself.js';

const forever = <Answer>() => new Promise<Answer>(() => {});

const tooLong = () => new GitTookTooLong(['rev-parse'], 'git did not end in 20 seconds.');

/** The disk of a repository on a board by itself, which does not answer, or not in time. */
export class SilentDisk {
  /** How often git was asked what has become of a worktree on it. */
  asked = 0;
  /** When it answers again, by the clock that only goes on. */
  answersAt = 0;
  private saysThatNothingIsThere: () => void = () => {
    throw new Error('No step before this one has a server start beside such a disk.');
  };

  constructor(private readonly world: TFlowWorld) {}

  /** As a network drive does that lost its network. */
  async saysNothing(id: string): Promise<void> {
    (await this.on(id)).isTheCopyAtItsPlace = forever;
  }

  async answersWithAnError(id: string): Promise<void> {
    (await this.on(id)).isTheCopyAtItsPlace = () => Promise.reject(new Error('EIO'));
  }

  async answersIn(id: string, seconds: number): Promise<void> {
    const repository = await this.on(id);
    const answers = repository.isTheCopyAtItsPlace.bind(repository);
    this.answersAt = performance.now() + seconds * 1_000;
    const untilThen = new Promise((resolve) => setTimeout(resolve, seconds * 1_000));
    repository.isTheCopyAtItsPlace = () => untilThen.then(answers);
  }

  /** git takes too long whenever this says so of the nth time that it is asked. */
  async gitTakesTooLong(
    id: string,
    on: (nth: number) => boolean | Promise<boolean>,
  ): Promise<void> {
    const { worktrees } = (await this.on(id)).tools;
    const answers = worktrees.fateOf.bind(worktrees);
    worktrees.fateOf = async (worktree) => {
      this.asked += 1;
      if (await on(this.asked)) throw tooLong();
      return answers(worktree);
    };
  }

  /** The folder goes while git is asked for the first time. */
  async goesMeanwhile(id: string, to: string): Promise<void> {
    const place = await this.board.path(to);
    const { root } = (await this.on(id)).record;
    await this.gitTakesTooLong(id, async (nth) => {
      if (nth === 1) await rename(root, place);
      return true;
    });
  }

  /** The next server begins beside a disk that says nothing where this repository was. */
  hasNoWordFor(id: string): (board: OpenedBoard) => void {
    return (board) => {
      const known = board.repositories.find(id);
      if (!known) throw new Error(`There is no repository "${id}" on the board.`);
      const answers = known.isTheCopyAtItsPlace.bind(known);
      let isKnown = false;
      const silence = new Promise<void>((resolve) => {
        this.saysThatNothingIsThere = () => {
          isKnown = true;
          resolve();
        };
      });
      known.isTheCopyAtItsPlace = async () => {
        if (!isKnown) await silence;
        return answers();
      };
    };
  }

  answersNow(): void {
    this.saysThatNothingIsThere();
  }

  /** Whether an agent may be started on a piece of work. Throws why not. */
  async permits(title: string): Promise<void> {
    const { repositories, works } = await this.board.board();
    const { id, worktree } = this.board.workBefore(title);
    await new BoardPermit(repositories, works).toWorkOn({ work: id, worktree });
  }

  private get board(): BoardByItself {
    return this.world.its(BoardByItself);
  }

  private on(id: string): Promise<RepositoryOnBoard> {
    return this.board.onBoard(id);
  }
}

/** Time as T-Flow counts it for a disk, which passes only as a scenario says. On a Mac it goes on in its sleep. */
export class HeldSeconds {
  private seconds = 0;

  constructor(world: TFlowWorld) {
    const began = performance.now();
    const now = vi.spyOn(performance, 'now').mockImplementation(() => began + this.seconds * 1_000);
    void world.closing.add(async () => now.mockRestore());
  }

  pass(seconds: number): void {
    this.seconds += seconds;
  }
}

/** How long the last thing took that a scenario timed. */
export class Stopwatch {
  private took: number | null = null;

  async times(something: () => Promise<void>): Promise<void> {
    const began = performance.now();
    await something();
    this.took = (performance.now() - began) / 1_000;
  }

  /** In seconds. */
  get seconds(): number {
    if (this.took === null) throw new Error('No step before this one was timed.');
    return this.took;
  }
}
