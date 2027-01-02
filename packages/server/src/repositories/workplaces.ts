import type { WorkState } from '@t-flow/contract';
import type { KeyEraser } from '../access/key-eraser.js';
import { NotNow } from '../agents/not-now.js';
import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import { inTimeOr } from '../system/in-time.js';
import type { Log } from '../system/log.js';
import { isThere } from '../system/what-is-there.js';
import type { WorkRecord } from '../work/work-record.js';
import { GitFailure } from '../workspace/git.js';
import type { Workplace } from '../workspace/workspace.js';
import type { WorktreeFate } from '../workspace/worktree-keeper.js';
import type { Repositories } from './repositories.js';

/** How long a repository that comes back waits for what is found of the worktrees of its agents. */
const FOUND_WITHIN_MS = 10_000;

/** How long a disk gets to say whether a worktree is there. */
const SAID_WITHIN_MS = 2_000;

/** Work that has a worktree, as all has that is not done. */
type Placed = WorkRecord & { worktree: string };

/** What the workplaces are found with. */
export interface WorkplaceParts {
  repositories: Pick<Repositories, 'of' | 'onceItAnswers'>;
  works: Pick<WorkRepository, 'find' | 'inStates' | 'keepWorkspace'>;
  /** Tells that a piece of work is in another place now, which no move is behind. */
  tell: (work: string) => void;
  log: Log;
  /** Takes T-Flow's keys out of what git says: why work is lost is kept, and its agent is told of it. */
  keys: Pick<KeyEraser, 'erase'>;
}

/**
 * Where the agent of each piece of work can work. That is its worktree, for as long as it is there. Once
 * it is gone, nothing is started over by itself: the work says what is gone, and the human has the
 * worktree made anew from the branch, if there is one, by trying the work again. Only work that no agent
 * was ever on begins where it can.
 */
export class Workplaces {
  constructor(private readonly parts: WorkplaceParts) {}

  /**
   * Why agents of these repositories cannot go on, by the id of their work: the worktree they were in is
   * gone. What cannot be found out in time is left out, and found once the agent is to go on.
   */
  async lostIn(repositories: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const lost = new Map<string, string>();
    const looks = this.parts.works
      .inStates(repositories, ['working', 'asking'])
      .map(async (work) => {
        const why = isPlaced(work) && hasBegun(work) ? await this.whyLost(work) : null;
        if (why !== null) lost.set(work.id, why);
      });
    const all = Promise.allSettled(looks);
    await inTimeOr(all, FOUND_WITHIN_MS, null);
    return new Map(lost);
  }

  /** Whether the worktree of an agent is not there any more. That a disk does not say so is no yes. */
  async isGone(id: string): Promise<boolean> {
    const worktree = this.parts.works.find(id)?.worktree;
    if (!worktree) return false;
    const look = isThere(worktree).catch(() => true);
    return !(await inTimeOr(look, SAID_WITHIN_MS, true));
  }

  /** The worktree of an agent that is to start now. Refuses when it is gone, unless no agent was ever in it. */
  async forAgent(id: string): Promise<string> {
    const { repositories, works, tell } = this.parts;
    const work = works.find(id);
    if (!work || !isPlaced(work)) {
      throw new Error('This work has no worktree for an agent to work in.');
    }
    const repository = repositories.of(work);
    const { worktrees } = repository.tools;
    const fate = await repositories.onceItAnswers(repository, () =>
      worktrees.fateOf(work.worktree),
    );
    if (fate === 'ours') return work.worktree;
    if (hasBegun(work)) {
      throw new Refusal('repository_not_there', await this.toldOf(work, fate));
    }
    const workspace = await worktrees.anew(work, true);
    if (workspace === null) throw new Error('Its worktree could not be made.');
    if (!works.find(id)) {
      await worktrees.release(workspace, true);
      throw new Error('This work was taken off the board.');
    }
    works.keepWorkspace(id, workspace);
    tell(id);
    return workspace.worktree;
  }

  /** Where failed work can be tried again. Its worktree is made anew for that when it is gone. */
  toTryAgain(id: string): Promise<Workplace> {
    return this.anewWhen('failed', id);
  }

  /**
   * Where the agent of work at a gate can read what the human writes to it. There is no Retry at a gate,
   * so its worktree is made anew for that when it is gone.
   */
  toBeWrittenTo(id: string): Promise<Workplace> {
    return this.anewWhen('waiting', id);
  }

  /** Has the worktree of work in this state made anew when it is gone. Other work is not looked at. */
  private async anewWhen(state: WorkState, id: string): Promise<Workplace> {
    const work = this.parts.works.find(id);
    // No agent was ever on it: a worktree is made for it as its agent starts.
    if (work?.state !== state || !isPlaced(work) || !hasBegun(work)) return { kind: 'there' };
    const { repositories, log } = this.parts;
    const repository = repositories.of(work);
    const { worktrees } = repository.tools;
    let fate: WorktreeFate;
    try {
      fate = await repositories.onceItAnswers(repository, () => worktrees.fateOf(work.worktree));
    } catch (error) {
      // The repository went just now. Its work is taken up once that is back.
      if (error instanceof NotNow) return { kind: 'there' };
      if (!(error instanceof GitFailure)) throw error;
      return this.lost(`Its worktree could not be seen: ${error.message}`);
    }
    if (fate === 'ours') return { kind: 'there' };
    try {
      const workspace = await worktrees.anew(work, false);
      if (workspace !== null) {
        return { kind: 'anew', workspace, leftAt: fate === 'cut-off' ? work.worktree : null };
      }
      return { kind: 'lost', why: await this.toldOf(work, fate) };
    } catch (error) {
      if (error instanceof Refusal) return this.lost(`${gone(work)} ${error.message}`);
      if (!(error instanceof GitFailure)) throw error;
      log.error(`The worktree of "${work.title}" could not be made anew.`, error, work.id);
      return this.lost(`${gone(work)} It could not be made anew: ${error.message}`);
    }
  }

  private lost(why: string): Workplace {
    return { kind: 'lost', why: this.parts.keys.erase(why) };
  }

  /** Why the agent of this work cannot go on. `null`: it can, its worktree is there. */
  private async whyLost(work: Placed): Promise<string | null> {
    const fate = await this.parts.repositories.of(work).tools.worktrees.fateOf(work.worktree);
    return fate === 'ours' ? null : this.toldOf(work, fate);
  }

  /** What is gone, and what there is to go on from. */
  private async toldOf(work: Placed, fate: Exclude<WorktreeFate, 'ours'>): Promise<string> {
    const { tools, record } = this.parts.repositories.of(work);
    const { branch, worktree, state } = work;
    const source = await tools.worktrees.sourceOf(branch);
    return [gone(work), left(), goOnFrom()].filter(Boolean).join(' ');

    function left(): string {
      switch (fate) {
        case 'gone':
          return '';
        case 'cut-off':
          return `Its files are still in ${worktree}, but no longer part of a repository. They stay as they are.`;
        case 'not-ours':
          return `What is there is no worktree of ${record.name}, and stays as it is.`;
        default: {
          const unknown: never = fate;
          return unknown;
        }
      }
    }

    function goOnFrom(): string {
      switch (source) {
        case 'here':
          return madeAnew(`from the branch ${branch}, with what was committed there`);
        case 'pushed':
          return madeAnew(`from the branch ${branch}, as that was pushed`);
        case null:
          return `The branch ${branch} is gone too, so there is nothing to go on from.`;
        default: {
          const unknown: never = source;
          return unknown;
        }
      }
    }

    function madeAnew(from: string): string {
      if (state !== 'waiting') return `Retry makes it anew ${from}.`;
      return `It is made anew ${from}, once you write to its agent again.`;
    }
  }
}

const gone = ({ worktree }: Placed) => `Its worktree is gone: ${worktree}.`;

const isPlaced = (work: WorkRecord): work is Placed => work.worktree !== null;

/** Whether an agent was ever on it: only then is there something to lose. */
const hasBegun = ({ agentReference }: WorkRecord) => agentReference !== null;
