import { VERSION } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { SessionMemory } from '../../services/browser/session-memory';
import type { LinkStore } from '../link/link-store';
import { LimitReading } from '../project/limit-reading';
import { PermissionsReading } from '../project/permissions-reading';
import type { ProjectStore } from '../project/project-store';
import type { UsageLevel } from '../project/usage-level';
import { dollars, tokens } from '../project/usage-reading';
import type { HereStore } from '../repositories/here-store';
import type { RouterStore } from '../router/router-store';
import type { TimeStore } from '../time/time-store';

/** Which server's Restored banner was dismissed in this tab, by when that server started. */
const DISMISSED = 't-flow.restored-dismissed';

/** How many agents run against the limit, and how much work is queued behind them. */
export interface AgentsMeter {
  /** `4/4` */
  reading: string;
  /** `+1 queued`, in the parts of which a narrow window shows the first. `null`: nothing is. */
  queued: { count: string; word: string } | null;
  /** One pip per place, lit for each agent running. */
  pips: boolean[];
  /** The same in a sentence, for a pointer resting on it. */
  inWords: string;
}

/** What the Restored banner says, each part split where the type changes weight. */
export interface RestoredReport {
  /** `null`: nothing was lost. */
  lost: { lead: string; rest: string } | null;
  resumed: { lead: string; rest: string } | null;
  gates: string | null;
  waiting: { lead: string; rest: string } | null;
}

interface ShellStores {
  link: Pick<LinkStore, 'isLost'>;
  project: Pick<ProjectStore, 'project'>;
  here: Pick<HereStore, 'repository'>;
  router: Pick<RouterStore, 'route'>;
  time: Pick<TimeStore, 'now'>;
}

/**
 * The frame around every view: the top bar's words and meter, the banners that are true of the
 * whole app, the status bar's small print, and the sheet of keys.
 */
export class ShellStore {
  keysAreOpen = false;
  /**
   * The start of the server whose Restored banner the human dismissed in this tab. Another
   * server may have restored work again, and that is news.
   */
  private dismissedFor: string | null;

  constructor(
    private readonly memory: Pick<SessionMemory, 'recall' | 'remember'>,
    private readonly stores: ShellStores,
  ) {
    this.dismissedFor = memory.recall(DISMISSED);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The version the wordmark wears on its plate. */
  get version(): string {
    return VERSION;
  }

  /** The repository the app was opened in, by name. `null`: in none. */
  get repository(): string | null {
    return this.stores.here.repository?.name ?? null;
  }

  /** Which of the two views the top bar marks: a piece of work belongs to the board. */
  get currentView(): 'board' | 'flows' {
    return this.stores.router.route.view === 'flows' ? 'flows' : 'board';
  }

  /** True on the board itself, which is the page the Board link names. */
  get isOnTheBoard(): boolean {
    return this.stores.router.route.view === 'board';
  }

  get meter(): AgentsMeter | null {
    const agents = this.stores.project.project?.agents;
    if (!agents) return null;
    const { running, limit, queued } = agents;
    const queuedWords =
      queued === 1 ? '1 piece of work is queued.' : `${queued} pieces of work are queued.`;
    return {
      reading: `${running}/${limit}`,
      queued: queued > 0 ? { count: `+${queued}`, word: 'queued' } : null,
      pips: Array.from({ length: limit }, (_, place) => place < running),
      inWords: `${running} of ${limit} agents are running.${queued > 0 ? ` ${queuedWords}` : ''}`,
    };
  }

  /** What the day has cost so far: its tokens, and its dollars. */
  get usageToday(): { tokens: string; cost: string } | null {
    const usage = this.stores.project.project?.usageToday;
    if (!usage || usage.inputTokens + usage.outputTokens === 0) return null;
    return { tokens: tokens(usage.inputTokens + usage.outputTokens), cost: dollars(usage.costUsd) };
  }

  /**
   * How much of the plan's limits is used, of those that are known. None while the link is lost:
   * they go on moving without it.
   */
  get limits(): UsageLevel[] {
    const plan = this.stores.project.project?.planUsage;
    if (!plan || this.stores.link.isLost) return [];
    const { now } = this.stores.time;
    const { fiveHour, week } = plan;
    return [
      fiveHour && new LimitReading({ name: '5-hour limit', label: '5h' }, fiveHour, now).level,
      week && new LimitReading({ name: 'Weekly limit', label: 'week' }, week, now).level,
    ].filter((level) => level !== null);
  }

  /** How many heavy commands run at once, and how many wait. `null`: nothing limits them. */
  get heavyCommands(): { reading: string; waiting: string | null } | null {
    const heavy = this.stores.project.project?.heavy;
    if (!heavy || this.stores.link.isLost) return null;
    return {
      reading: `${heavy.running}/${heavy.limit}`,
      waiting: heavy.waiting > 0 ? `${heavy.waiting} waiting` : null,
    };
  }

  /** What agents may do without asking. `null` while the link is lost: the next server may differ. */
  get permissions(): PermissionsReading | null {
    const permissions = this.stores.project.project?.permissions;
    if (!permissions || this.stores.link.isLost) return null;
    return new PermissionsReading(permissions);
  }

  /** What was restored, while the server says so and the human has not dismissed it. */
  get restored(): RestoredReport | null {
    const { project } = this.stores.project;
    // While the link is lost there is no server to speak of: the banner waits for the next one.
    if (!project?.restored || this.stores.link.isLost) return null;
    if (project.startedAt === this.dismissedFor) return null;
    const { resumed, gatesOpen, waitingOnYou, lost = 0 } = project.restored;
    return {
      lost:
        lost > 0
          ? {
              lead: `${lost} ${lost === 1 ? 'agent' : 'agents'} cannot go on`,
              rest: `: ${lost === 1 ? 'its worktree is' : 'their worktrees are'} gone.`,
            }
          : null,
      resumed:
        resumed > 0
          ? {
              lead: `${resumed} ${resumed === 1 ? 'agent' : 'agents'} resumed`,
              rest: ` from ${resumed === 1 ? 'its' : 'their'} last saved step`,
            }
          : null,
      gates:
        gatesOpen > 0
          ? `${gatesOpen} ${gatesOpen === 1 ? 'gate is' : 'gates are'} still open`
          : null,
      waiting:
        waitingOnYou > 0
          ? {
              lead: `${waitingOnYou} ${waitingOnYou === 1 ? 'agent waits' : 'agents wait'} for you`,
              rest: `: ${waitingOnYou === 1 ? 'it was' : 'they were'} in the middle of a command.`,
            }
          : null,
    };
  }

  dismissRestored(): void {
    const { project } = this.stores.project;
    if (!project) return;
    this.dismissedFor = project.startedAt;
    this.memory.remember(DISMISSED, project.startedAt);
  }

  openKeys(): void {
    this.keysAreOpen = true;
  }

  closeKeys(): void {
    this.keysAreOpen = false;
  }
}
