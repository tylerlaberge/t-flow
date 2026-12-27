import type { ServerEvent, Work } from '@t-flow/contract';
import { makeAutoObservable, observable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';

type WorkChange = Extract<ServerEvent, { type: 'work' | 'removed' }>;

/** Every piece of work the server holds, in the order it was added, kept current. */
export class WorksStore {
  /** True once the list was read at least once: only then is "no work" known. */
  loaded = false;
  private readonly byId = observable.map<string, Work>([], { deep: false });
  private readonly copy: LiveCopy<Work[], WorkChange>;
  private stops: (() => void)[] = [];

  constructor(
    api: Pick<TFlowApi, 'listWork'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'hear'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({ load: () => api.listWork(), take: this.take, apply: this.apply });
  }

  mount(): void {
    this.stops = [this.link.whenLinked(() => void this.copy.refresh()), this.link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** All work, oldest first. */
  get all(): Work[] {
    return [...this.byId.values()];
  }

  find(id: string): Work | null {
    return this.byId.get(id) ?? null;
  }

  private heard = (event: ServerEvent): void => {
    if (event.type === 'work' || event.type === 'removed') this.copy.hear(event);
  };

  private take = (works: Work[]): void => {
    this.byId.replace(works.map((work) => [work.id, work]));
    this.loaded = true;
  };

  private apply = (change: WorkChange): void => {
    switch (change.type) {
      case 'work':
        this.byId.set(change.data.id, change.data);
        break;
      case 'removed':
        this.byId.delete(change.data.id);
        break;
      default:
        change satisfies never;
    }
  };
}
