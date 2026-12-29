import type { Work } from '@t-flow/contract';
import { reaction } from 'mobx';
import type { BrowserTab } from '../../services/browser/browser-tab';
import type { Notifier } from '../../services/browser/notifier';
import { ticketBeside } from '../links/work-links';
import { addressOfWork } from '../router/route';
import type { RouterStore } from '../router/router-store';
import type { WorksStore } from '../works/works-store';

/** What waits on the human at one moment: each work's id, and since when it has waited. */
interface Waiting {
  known: boolean;
  since: Map<string, string | null>;
}

/** A notification's two lines. */
export interface Notice {
  title: string;
  body: string;
}

/** What a notification says about work that began to wait on the human. */
export function noticeOf(work: Work): Notice {
  const where = [work.title, ticketBeside(work), `${work.stage}, cycle ${work.cycle}`]
    .filter((part) => part !== null)
    .join(' · ');
  switch (work.state) {
    case 'failed':
      return { title: `Failed: ${work.title}`, body: work.failure ?? '' };
    case 'interrupted':
      return { title: `Interrupted: ${work.title}`, body: work.live ?? '' };
    case 'asking':
      return { title: work.question?.question ?? 'The agent asks', body: where };
    case 'waiting':
    case 'queued':
    case 'working':
    case 'paused':
    case 'done':
      return { title: work.step ?? work.title, body: where };
    default:
      return work.state satisfies never;
  }
}

/**
 * Raises a browser notification when work begins to wait on the human while they are in
 * another window. Never for what already waited when the app was opened, and never while the
 * page is in view: the board itself shows it then.
 */
export class AwayNoticesStore {
  private stop: (() => void) | null = null;

  constructor(
    private readonly notifier: Pick<Notifier, 'raise'>,
    private readonly tab: Pick<BrowserTab, 'inView' | 'bringToFront'>,
    private readonly works: Pick<WorksStore, 'all' | 'loaded'>,
    private readonly router: Pick<RouterStore, 'go'>,
  ) {}

  mount(): void {
    this.stop = reaction(() => this.waiting(), this.compare);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  private waiting(): Waiting {
    const waiting = this.works.all.filter((work) => work.needsYou);
    return {
      known: this.works.loaded,
      since: new Map(waiting.map((work) => [work.id, work.needsYouSince])),
    };
  }

  private compare = (now: Waiting, before: Waiting): void => {
    // The first reading is what already waited: nothing in it is news.
    if (!before.known || this.tab.inView) return;
    for (const work of this.works.all) {
      const since = now.since.get(work.id);
      const isNews = now.since.has(work.id) && before.since.get(work.id) !== since;
      if (isNews) this.raise(work);
    }
  };

  private raise(work: Work): void {
    const { title, body } = noticeOf(work);
    this.notifier.raise(title, body, () => {
      this.tab.bringToFront();
      this.router.go(addressOfWork(work.id));
    });
  }
}
