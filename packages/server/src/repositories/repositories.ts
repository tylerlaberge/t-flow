import { setTimeout as sleep } from 'node:timers/promises';
import type { KnownRepository, RepositoryStanding } from '@t-flow/contract';
import { Refusal } from '../errors/refusal.js';
import type { Clock } from '../system/clock.js';
import { inTimeOr } from '../system/in-time.js';
import type { Log } from '../system/log.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import type { RepositoryPlace } from '../workspace/repository.js';
import type { RegisterRepository, RepositoryRecord } from './register.repository.js';
import type { RepositoryOnBoard } from './repository-on-board.js';

/** How often the repositories are looked at, whatever else happens: a disk is plugged in unasked. */
const LOOK_EVERY_MS = 15_000;
/** How soon a disk is asked again that somebody waits for. */
const LOOK_AGAIN_MS = 250;
/** How long a disk gets to have a mark written on it. */
const LEAVES_MARK_WITHIN_MS = 10_000;
/** How long a server that starts waits for the agents that it takes up. */
const TAKES_UP_WITHIN_MS = 5_000;

/** What happens on the board as repositories come and go. */
export interface ComingAndGoing {
  /**
   * Agents may run in these from now on: what an earlier server left there is taken up. It has to be
   * so on the board by the time this returns its promise, since from then on moves count it in.
   */
  takenUp(repositories: string[]): Promise<void>;
  /** Nothing can run in it any more: its agents are let go. */
  gone(repository: string): Promise<void>;
  /** One was added, or stands differently, and so the work of these is on hold now, or no more. */
  changed(otherwise: string[]): void;
}

/** What a look at a repository found, and what the board does about it, until that is done. */
interface Noticed {
  found: RepositoryStanding;
  followed: Promise<unknown>;
}

/**
 * The repositories of the board. Whatever is done, is done in one of them, and only in one that the
 * human trusts and that is there: each is asked about by itself, and what is wrong with one is
 * nothing to the others.
 */
export class Repositories {
  private readonly known = new Map<string, RepositoryOnBoard>();
  private follower: ComingAndGoing | null = null;
  /** The last answer that each repository is trusted, until it was taken. */
  private readonly answers = new Map<string, Promise<void>>();
  private lookingAgain: NodeJS.Timeout | undefined;
  private isOver = false;

  constructor(
    private readonly register: RegisterRepository,
    private readonly trusts: TrustRepository,
    private readonly onBoard: (record: RepositoryRecord) => RepositoryOnBoard,
    private readonly clock: Clock,
    private readonly log: Log,
  ) {
    for (const record of register.all()) this.known.set(record.id, onBoard(record));
  }

  /** Every one, in the order T-Flow was opened in them. */
  get all(): RepositoryOnBoard[] {
    return [...this.known.values()];
  }

  get shown(): KnownRepository[] {
    return this.all.map((repository) => repository.shown);
  }

  /** Those that agents run in. Whatever starts or counts agents asks for these. */
  get ready(): string[] {
    return this.all.filter(({ standing }) => standing === 'ready').map(({ id }) => id);
  }

  /**
   * Those whose work is shown as it stands. The work of any other is on hold: nothing happens to it,
   * so it waits on nobody and is in nobody's way. Where agents run in none, work whose repository is
   * still to be trusted is shown as it was left: that is what the human is asked about.
   */
  get notOnHold(): string[] {
    const { ready } = this;
    return this.all
      .filter(
        ({ standing }) =>
          standing === 'ready' || (standing === 'not-trusted' && ready.length === 0),
      )
      .map(({ id }) => id);
  }

  find(id: string): RepositoryOnBoard | undefined {
    return this.known.get(id);
  }

  /**
   * The repository a request is about: the one it names, or the only one there is. `null`: it names
   * none, and there are several, or none.
   */
  namedOrOnly(id: string | undefined): RepositoryOnBoard | null {
    if (id === undefined) {
      const [only, ...others] = this.all;
      return only && others.length === 0 ? only : null;
    }
    const found = this.known.get(id);
    if (found) return found;
    throw new Refusal('unknown_repository', `There is no repository "${id}" on the board.`);
  }

  /** The same, for what cannot be done without one. */
  named(id: string | undefined): RepositoryOnBoard {
    const found = this.namedOrOnly(id);
    if (found) return found;
    if (this.known.size === 0) {
      throw new Refusal(
        'repository_needed',
        'There is no repository on the board yet. Run t-flow start in a git repository.',
      );
    }
    throw new Refusal(
      'repository_needed',
      `Say which repository this is for: ${[...this.known.keys()].join(', ')}.`,
    );
  }

  /** The one of a piece of work. */
  of(work: { repository: string }): RepositoryOnBoard {
    return this.named(work.repository);
  }

  /**
   * The one whose copy is at this place now. A new clone in the place of a copy that was trusted is
   * another repository. `null`: the copy there is none that is on the board.
   */
  async at(gitFolder: string): Promise<RepositoryOnBoard | null> {
    // The last that was opened there first: those before it were deleted, one after the other.
    for (const known of this.all.reverse()) {
      if (known.record.gitFolder !== gitFolder) continue;
      if (await known.isTheCopyAtItsPlace()) return known;
    }
    return null;
  }

  /** Puts a repository on the board that was kept in the register just now. It is still to be looked at. */
  add(record: RepositoryRecord): RepositoryOnBoard {
    const added = this.onBoard(record);
    this.known.set(record.id, added);
    return added;
  }

  /** Keeps that a repository is called something else, or is seen from another of its checkouts. */
  update(repository: RepositoryOnBoard, place: RepositoryPlace): void {
    const { name, root, remote } = place;
    const { record } = repository;
    if (record.name === name && record.root === root && record.remote === remote) return;
    const next = { ...record, name, root, remote };
    this.register.update(next);
    repository.isNow(next);
    this.follower?.changed([]);
  }

  // How they stand

  /**
   * Finds how every one stands as a server begins, and has the board taken up. All are looked at
   * before any is taken up: the places agents run in are for all, and would be counted wrong while
   * one is still missing. That is done at once. For what it sets off, such as an agent that has to be
   * started in each, nobody waits long: the board can be seen meanwhile. From then on the
   * repositories are looked at again and again.
   */
  async begin(follower: ComingAndGoing): Promise<void> {
    await Promise.all(
      this.all.map(async (repository) => {
        repository.standing = await repository.look();
      }),
    );
    this.follower = follower;
    await inTimeOr(
      this.tell((told) => told.takenUp(this.ready)),
      TAKES_UP_WITHIN_MS,
      undefined,
    );
    this.lookingAgain = setInterval(() => void this.lookAtAll(), LOOK_EVERY_MS);
    this.lookingAgain.unref();
  }

  /** From here on nothing is taken up and nobody is let go: the server ends. */
  stop(): void {
    this.isOver = true;
    this.follower = null;
    clearInterval(this.lookingAgain);
  }

  /** Looks at every one, each by itself, and has the board follow. */
  async lookAtAll(): Promise<void> {
    await Promise.all(this.all.map((repository) => this.lookAt(repository)));
  }

  /** As every one is shown, after a look at each. What the board does about it goes on meanwhile. */
  async lookedAt(): Promise<KnownRepository[]> {
    await Promise.all(this.all.map((repository) => this.notice(repository)));
    return this.shown;
  }

  /** Looks how one stands, and has the board follow: its work is taken up, or its agents are let go. */
  async lookAt(repository: RepositoryOnBoard): Promise<RepositoryStanding> {
    const { found, followed } = await this.notice(repository);
    await followed;
    return found;
  }

  /**
   * Whether agents run in a repository, once that is certain: a disk that may only be slow is waited
   * for, for as long as it may only be that. So nothing is held back, and nothing fails, because of a
   * few seconds. What is held back when it is no longer ready is taken up later, with everything else
   * that was left there.
   */
  async isReady(id: string): Promise<boolean> {
    const repository = this.known.get(id);
    while (repository && !this.isOver) {
      const { found } = await this.notice(repository);
      if (found === repository.standing) return found === 'ready';
      await sleep(LOOK_AGAIN_MS);
    }
    return false;
  }

  /** Looks how one stands. `followed`: what the board does about it, once that is done. */
  private async notice(repository: RepositoryOnBoard): Promise<Noticed> {
    const found = await repository.look();
    // Nothing may come between what is said here of how it stands, and what the board makes of it.
    const onHoldBefore = this.onHold;
    const { standing: before } = repository;
    // Agents are not let go because a disk is slow. Until that is certain nothing new is done there.
    const isUncertain = before === 'ready' && repository.mayOnlyBeSlow;
    if (found === before || isUncertain) return { found, followed: Promise.resolve() };
    repository.standing = found;
    let followed = Promise.resolve();
    if (found === 'ready') {
      followed = this.tell((follower) => follower.takenUp([repository.id]));
    } else if (before === 'ready') {
      followed = this.tell((follower) => follower.gone(repository.id));
    }
    this.tellOfHold(onHoldBefore, repository);
    return { found, followed };
  }

  /** Refuses unless agents may run in it now. What is found is not remembered: it is looked at anew. */
  async mustBeReady(repository: RepositoryOnBoard): Promise<void> {
    this.refuseUnlessReady(repository, await this.lookAt(repository));
  }

  /** Refuses unless its folder is there, trusted or not: something is only read in it. */
  async mustBeThere(repository: RepositoryOnBoard): Promise<void> {
    this.refuseGone(repository, await repository.look());
  }

  /** Refuses unless this is how a repository stands that agents may run in. */
  refuseUnlessReady(repository: RepositoryOnBoard, standing: RepositoryStanding): void {
    this.refuseUntrusted(standing);
    this.refuseGone(repository, standing);
  }

  /** Refuses where all that there is, is a repository that a stranger may have written. */
  refuseWhileNoneIsTrusted(): void {
    if (this.ready.length > 0) return;
    for (const { standing } of this.all) this.refuseUntrusted(standing);
  }

  /**
   * The human trusts the copy of the repository that is there now. It gets a mark, by which it is
   * known from any other that comes to its place. Saying so again changes nothing.
   */
  trust(repository: RepositoryOnBoard): Promise<void> {
    // One answer at a time: the mark in the repository and the one that is kept have to be the same.
    const before = this.answers.get(repository.id) ?? Promise.resolve();
    const answered = before.then(() => this.takeAnswer(repository));
    this.answers.set(
      repository.id,
      answered.catch(() => undefined),
    );
    return answered;
  }

  private async takeAnswer(repository: RepositoryOnBoard): Promise<void> {
    const found = await this.lookAt(repository);
    this.refuseGone(repository, found);
    if (found === 'ready') return;
    const mark = await inTimeOr(repository.state.leaveMark(), LEAVES_MARK_WITHIN_MS, null);
    // A mark that is left later is of no use: only one that is kept here says that it is trusted.
    if (mark === null) this.refuseGone(repository, 'not-there');
    else this.keepTrust(repository, mark);
    await this.lookAt(repository);
  }

  private keepTrust({ id, record: { gitFolder } }: RepositoryOnBoard, mark: string): void {
    this.trusts.keep(id, { gitFolder, mark }, this.clock.timestamp());
  }

  refuseUntrusted(standing: RepositoryStanding): void {
    if (standing !== 'not-trusted') return;
    throw new Refusal(
      'not_trusted',
      'This repository is not trusted yet. T-Flow asks you in the app, and changes nothing before you say so.',
    );
  }

  private refuseGone({ record }: RepositoryOnBoard, standing: RepositoryStanding): void {
    if (standing !== 'not-there') return;
    throw new Refusal(
      'repository_not_there',
      `The repository ${record.name} is not at ${record.root} now, so nothing can be done in it.`,
    );
  }

  private get onHold(): Set<string> {
    const shown = new Set(this.notOnHold);
    return new Set([...this.known.keys()].filter((id) => !shown.has(id)));
  }

  /** Tells of a repository that stands differently, and of others whose work that puts on hold or frees. */
  private tellOfHold(before: ReadonlySet<string>, { id }: RepositoryOnBoard): void {
    const now = this.onHold;
    const otherwise = [...this.known.keys()].filter(
      (known) => known === id || before.has(known) !== now.has(known),
    );
    this.follower?.changed(otherwise);
  }

  /** What goes wrong with one repository is told in the log, and is no matter of the others. */
  private async tell(happening: (follower: ComingAndGoing) => Promise<void>): Promise<void> {
    try {
      if (this.follower) await happening(this.follower);
    } catch (error) {
      this.log.error('T-Flow could not follow a repository that came or went.', error);
    }
  }
}
