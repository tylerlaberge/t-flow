import { VERSION } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { SessionMemory } from '../../services/browser/session-memory';
import type { LinkStore } from '../link/link-store';
import type { ProjectStore } from '../project/project-store';
import { dollars, tokens } from '../project/usage-reading';
import type { RouterStore } from '../router/router-store';

const DISMISSED = 't-flow.restored-dismissed';

/** How many agents run against the limit, and how much work is queued behind them. */
export interface AgentsMeter {
  /** `4/4` */
  reading: string;
  /** `+1 queued`, when anything is. */
  queued: string | null;
  /** One pip per place, lit for each agent running. */
  pips: boolean[];
  /** The same in a sentence, for a pointer resting on it. */
  inWords: string;
}

/** What the Restored banner says, each part split where the type changes weight. */
export interface RestoredReport {
  resumed: { lead: string; rest: string } | null;
  gates: string | null;
  waiting: { lead: string; rest: string } | null;
}

interface ShellStores {
  link: Pick<LinkStore, 'whenLost' | 'isLost'>;
  project: Pick<ProjectStore, 'project'>;
  router: Pick<RouterStore, 'route'>;
}

/**
 * The frame around every view: the top bar's words and meter, the banners that are true of the
 * whole app, the status bar's small print, and the sheet of keys.
 */
export class ShellStore {
  keysAreOpen = false;
  /** True once the human dismissed the Restored banner in this tab. */
  restoredIsDismissed: boolean;
  private stop: (() => void) | null = null;

  constructor(
    private readonly memory: Pick<SessionMemory, 'recall' | 'remember' | 'forget'>,
    private readonly stores: ShellStores,
  ) {
    this.restoredIsDismissed = memory.recall(DISMISSED) !== null;
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    // A server that comes back may have restored work again: that is news each time.
    this.stop = this.stores.link.whenLost(this.forgetDismissal);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** The version the wordmark wears on its plate. */
  get version(): string {
    return VERSION;
  }

  get repository(): string | null {
    return this.stores.project.project?.repository ?? null;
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
      queued: queued > 0 ? `+${queued} queued` : null,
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

  /** What was restored, while the server says so and the human has not dismissed it. */
  get restored(): RestoredReport | null {
    const restored = this.stores.project.project?.restored;
    // While the link is lost there is no server to speak of: the banner waits for the next one.
    if (!restored || this.restoredIsDismissed || this.stores.link.isLost) return null;
    const { resumed, gatesOpen, waitingOnYou } = restored;
    return {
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
    this.restoredIsDismissed = true;
    this.memory.remember(DISMISSED, 'yes');
  }

  openKeys(): void {
    this.keysAreOpen = true;
  }

  closeKeys(): void {
    this.keysAreOpen = false;
  }

  private forgetDismissal = (): void => {
    this.restoredIsDismissed = false;
    this.memory.forget(DISMISSED);
  };
}
