import { autorun, makeAutoObservable } from 'mobx';
import type { BrowserTab } from '../../services/browser/browser-tab';
import type { RouterStore } from '../router/router-store';
import type { WorksStore } from '../works/works-store';
import type { AttentionStore } from './attention-store';

const NAME = 'T-Flow';
const ICON = '/favicon.svg';
const ICON_WITH_MARK = '/favicon-attn.svg';

/**
 * What the browser tab says while the human looks elsewhere: its title leads with the count
 * and the oldest thing waiting, and its icon gains a mark.
 */
export class TabSignalsStore {
  private stop: (() => void) | null = null;

  constructor(
    private readonly tab: Pick<BrowserTab, 'setTitle' | 'setIcon'>,
    private readonly attention: Pick<AttentionStore, 'count' | 'oldest'>,
    private readonly works: Pick<WorksStore, 'all' | 'find'>,
    private readonly router: Pick<RouterStore, 'route'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = autorun(() => {
      this.tab.setTitle(this.title);
      this.tab.setIcon(this.icon);
    });
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** `(2) Review the tests · Retry webhook deliveries — T-Flow`, or the view's own title. */
  get title(): string {
    const oldest = this.attention.oldest;
    if (oldest) return `(${this.attention.count}) ${oldest.todo} · ${oldest.title} — ${NAME}`;
    return this.titleOfView;
  }

  get icon(): string {
    return this.attention.count > 0 ? ICON_WITH_MARK : ICON;
  }

  private get titleOfView(): string {
    const route = this.router.route;
    switch (route.view) {
      case 'flows':
        return `Flows — ${NAME}`;
      case 'work': {
        const work = this.works.find(route.id);
        return work ? `${work.title} — ${NAME}` : NAME;
      }
      case 'board': {
        const working = this.works.all.filter((work) => work.state === 'working').length;
        return working > 0 ? `${NAME} · ${working} working` : NAME;
      }
      default:
        return route satisfies never;
    }
  }
}
