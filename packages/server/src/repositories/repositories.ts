import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import type { KnownRepository, RepositoryStanding } from '@t-flow/contract';
import { NotNow } from '../agents/not-now.js';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import { StateFolder } from '../server/state-folder.js';
import { inTimeOr } from '../system/in-time.js';
import type { Log } from '../system/log.js';
import { asDisksSeeIt } from '../text/free-id.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import { GitTookTooLong } from '../workspace/git.js';
import { onDisk } from '../workspace/on-disk.js';
import type { RepositoryPlace } from '../workspace/repository.js';
import type { RegisterRepository, RepositoryRecord } from './register.repository.js';
import type { RepositoryOnBoard } from './repository-on-board.js';

/** How often the repositories are looked at, whatever else happens: a disk is plugged in unasked. */
const LOOK_EVERY_MS = 15_000;
/** How soon a disk is asked again that somebody waits for. */
const LOOK_AGAIN_MS = 250;
/** How often git is asked that does not answer in time, where the repository itself is seen to be there. */
const ASKS_GIT = 4;
/** How long a server that starts waits for the agents that it takes up. */
const TAKES_UP_WITHIN_MS = 5_000;

/** How long a disk gets to say what a folder on it is called now. */
const NAMES_WITHIN_MS = 2_000;

const nothing = () => Promise.resolve();

/** What happens on the board as repositories come and go. */
export interface ComingAndGoing {
  /**
   * Agents may soon run in these. Looks at what an earlier server left there, for as long as that takes
   * and changing nothing, and gives what takes it up. That has to be so on the board by the time it
   * returns its promise, since from then on moves count it in.
   */
  toTakeUp(repositories: string[]): Promise<() => Promise<void>>;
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
  private lookingAgain: NodeJS.Timeout | undefined;
  private isOver = false;

  constructor(
    private readonly register: RegisterRepository,
    private readonly trusts: TrustRepository,
    private readonly onBoard: (record: RepositoryRecord) => RepositoryOnBoard,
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
      if (!(await this.isAt(known, gitFolder))) continue;
      if (await known.isTheCopyAtItsPlace()) return known;
    }
    return null;
  }

  /** Whether this is the place of one. Its disk is only asked where the letters differ by their case. */
  private async isAt(known: RepositoryOnBoard, gitFolder: string): Promise<boolean> {
    const isIt = () => known.record.gitFolder === gitFolder;
    if (isIt() || asDisksSeeIt(known.record.gitFolder) !== asDisksSeeIt(gitFolder)) return isIt();
    await this.seen(known);
    return isIt();
  }

  /**
   * The one whose trusted copy this is, though the board has it at another place: its folder was moved or
   * renamed, and its mark went along. A folder that was copied has the mark as well: the one at its place
   * is the copy that is meant then. `null`: it is no such one.
   */
  async movedTo(gitFolder: string): Promise<RepositoryOnBoard | null> {
    const mark = await new StateFolder(gitFolder).mark();
    if (mark === null) return null;
    for (const known of this.all.reverse()) {
      const trusted = this.trusts.find(known.id);
      if (trusted?.mark !== mark || known.record.gitFolder === gitFolder) continue;
      // It is back where the human trusted it, after a copy of it was opened elsewhere.
      if (trusted.gitFolder === gitFolder) return known;
      if ((await this.seen(known)) !== 'not-there') {
        if (known.record.gitFolder === gitFolder) return known;
        continue;
      }
      if (!known.mayOnlyBeSlow) return known;
      // A server that starts does not wait for that disk, which may never answer. It takes this for a new
      // one until then, and nothing is lost by it: it is known once T-Flow is opened in it again.
      if (this.follower === null) continue;
      throw new CannotStart(
        `This may be ${known.record.name}, moved here from ${known.record.root}, and the disk there does not answer now. Try again in a minute.`,
      );
    }
    return null;
  }

  /** Puts a repository on the board that was kept in the register just now. It is still to be looked at. */
  add(record: RepositoryRecord): RepositoryOnBoard {
    const added = this.onBoard(record);
    this.known.set(record.id, added);
    return added;
  }

  /** Keeps that a repository is called something else, is seen from another of its checkouts, or was moved. */
  update(repository: RepositoryOnBoard, { name, root, gitFolder, remote }: RepositoryPlace): void {
    const { record } = repository;
    const next = { ...record, name, root, gitFolder, remote };
    if (isDeepStrictEqual(record, next)) return;
    this.register.update(next);
    repository.isNow(next);
    this.follower?.changed([]);
  }

  /**
   * Reads anew what each that is there is called, and what its remote is: it may have got one long after
   * T-Flow was opened in it, and is found again by that once its folder is gone.
   */
  async readNames(): Promise<void> {
    await Promise.all(
      this.all
        .filter(({ standing }) => standing === 'ready')
        .map(async (repository) => {
          const { record } = repository;
          const now = await repository.tools.repository.again().catch(() => null);
          if (now?.gitFolder !== record.gitFolder || repository.record !== record) return;
          this.update(repository, { ...record, name: now.name, remote: now.remote });
        }),
    );
  }

  /** Takes one off the board that has nothing there. */
  forget(repository: RepositoryOnBoard): void {
    this.register.remove(repository.id);
    this.known.delete(repository.id);
    this.follower?.changed([]);
  }

  /**
   * One that was taken for new is one of the others, whose own copy is gone: that one is at its place from
   * now on, and the new one is on the board no more. `also`: what else is kept with that, or not at all.
   */
  putInPlaceOf(newcomer: RepositoryOnBoard, known: RepositoryOnBoard, also: () => void): void {
    const { name, root, gitFolder, remote } = newcomer.record;
    // The board that it kept itself once was at the place where nothing is any more.
    const next = { ...known.record, name, root, gitFolder, remote, boardTaken: null };
    this.register.putInPlaceOf(newcomer.id, next, also);
    this.known.delete(newcomer.id);
    known.isNow(next);
    this.follower?.changed([]);
  }

  /** Refuses one that is on the board no more, as when another answer has made it one of the others. */
  mustBeOnBoard(repository: RepositoryOnBoard): void {
    const { id } = repository;
    if (this.known.get(id) === repository) return;
    throw new Refusal(
      'unknown_repository',
      `There is no repository "${id}" on the board any more.`,
    );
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
        repository.standing = await this.seen(repository);
      }),
    );
    const takeUp = await follower.toTakeUp(this.ready);
    this.follower = follower;
    await inTimeOr(this.tell(takeUp), TAKES_UP_WITHIN_MS, undefined);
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

  /**
   * Asks git something of a repository that agents run in, and again as long as its disk may only be slow:
   * that it did not answer in time says nothing. Throws a `NotNow` once no agent runs there any more. Where
   * git alone does not answer, that is an error after a few times.
   */
  async onceItAnswers<Answer>(
    repository: RepositoryOnBoard,
    ask: () => Promise<Answer>,
  ): Promise<Answer> {
    for (let asked = 1; ; asked += 1) {
      if (!(await this.isReady(repository.id))) throw new NotNow(repository.record.name);
      try {
        return await ask();
      } catch (error) {
        if (asked >= ASKS_GIT || !(error instanceof GitTookTooLong)) throw error;
      }
    }
  }

  /**
   * Looks how one stands, and has it called what its disk calls it now. Nothing was moved then: the place
   * that is trusted leads there still. But a folder whose letters were typed otherwise, or that a link has
   * taken the place of, would be another to git, and to whoever opens T-Flow in it.
   */
  private async seen(repository: RepositoryOnBoard): Promise<RepositoryStanding> {
    const found = await repository.look();
    const { record } = repository;
    const now = found === 'not-there' ? null : await calledNow(record);
    if (now === null || repository.record !== record) return found;
    // Then the link leads to one that the board has already, and there are not two at a place.
    const isOther = (known: RepositoryOnBoard) =>
      known.record.gitFolder === now.gitFolder && known.standing !== 'not-there';
    if (now.gitFolder !== record.gitFolder && this.all.some(isOther)) return found;
    const worktrees = [...this.register.worktreesOf(record.id)].map(
      async ([work, worktree]) => [work, await placeNow(worktree)] as const,
    );
    const places = await Promise.all(worktrees);
    if (repository.record !== record || this.known.get(record.id) !== repository) return found;
    const next = { ...record, ...now };
    this.register.callAnew(next, record.gitFolder, places);
    repository.isNow(next);
    this.follower?.changed([record.id]);
    return found;
  }

  /** Looks how one stands. `followed`: what the board does about it, once that is done. */
  private async notice(repository: RepositoryOnBoard): Promise<Noticed> {
    const found = await this.seen(repository);
    const { gitFolder } = repository.record;
    const isBack = found === 'ready' && repository.standing !== 'ready';
    const takeUp = (isBack && (await this.follower?.toTakeUp([repository.id]))) || nothing;
    // It was put at another place meanwhile, or taken off the board: this was found of something else.
    if (this.known.get(repository.id) !== repository) return { found, followed: nothing() };
    if (repository.record.gitFolder !== gitFolder) return this.notice(repository);
    // Nothing may come between what is said here of how it stands, and what the board makes of it.
    const onHoldBefore = this.onHold;
    const { standing: before } = repository;
    // Agents are not let go because a disk is slow. Until that is certain nothing new is done there.
    const isUncertain = before === 'ready' && repository.mayOnlyBeSlow;
    if (found === before || isUncertain) return { found, followed: nothing() };
    repository.standing = found;
    let followed = nothing();
    if (found === 'ready') followed = this.tell(takeUp);
    else if (before === 'ready') followed = this.tell((follower) => follower.gone(repository.id));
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

  refuseUntrusted(standing: RepositoryStanding): void {
    if (standing !== 'not-trusted') return;
    throw new Refusal(
      'not_trusted',
      'This repository is not trusted yet. T-Flow asks you in the app, and changes nothing before you say so.',
    );
  }

  /** Refuses where nothing of the repository is at its place. */
  refuseGone(repository: RepositoryOnBoard, standing: RepositoryStanding): void {
    if (standing === 'not-there') throw this.notThere(repository);
  }

  notThere({ record }: RepositoryOnBoard): Refusal {
    return new Refusal(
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

/** What its disk calls the place of a repository. `null`: that is what it is called here. */
async function calledNow({ root, gitFolder }: RepositoryPlace) {
  const now = { root: await placeNow(root), gitFolder: await placeNow(gitFolder) };
  return isDeepStrictEqual(now, { root, gitFolder }) ? null : now;
}

/** What its disk calls a place, or what that was called where the disk does not say. */
const placeNow = (path: string) =>
  inTimeOr(
    onDisk(path).catch(() => path),
    NAMES_WITHIN_MS,
    path,
  );
