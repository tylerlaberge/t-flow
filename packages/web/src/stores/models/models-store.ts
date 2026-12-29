import type { Model, Models } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import type { HereStore } from '../repositories/here-store';

/** The models an agent can run with, and what each is called. */
export class ModelsStore {
  private models: Models | null = null;
  private stop: (() => void) | null = null;
  /** How often they were asked for: only the answer to the last time counts. */
  private asked = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'models'>,
    private readonly link: Pick<LinkStore, 'whenLinked'>,
    private readonly here: Pick<HereStore, 'naming'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = this.link.whenLinked(() => void this.refresh());
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /**
   * Reads them again: the default follows Claude Code's own settings, which may change at any time,
   * and which a repository may have too. `repository`: where the agent would run.
   */
  async refresh(repository: string | null = this.here.naming): Promise<void> {
    this.asked += 1;
    const { asked } = this;
    try {
      const models = await this.api.models(repository);
      // Another repository was asked about since, and may have answered before this one.
      if (asked === this.asked) this.take(models);
    } catch {
      // The server is out of reach, or could not say: what was known before still stands.
    }
  }

  get all(): Model[] {
    return this.models?.models ?? [];
  }

  /** The model an agent gets when nobody names one. `null`: not known. */
  get default(): string | null {
    return this.models?.default ?? null;
  }

  /** What a model is called: `Haiku 5.5`. One that is not listed goes by what it was named by. */
  nameOf(model: string): string {
    return this.find(model)?.name ?? model;
  }

  /** The exact id a model's name comes to. One that is not listed is taken as it is. */
  idOf(model: string): string {
    return this.find(model)?.id ?? model;
  }

  private find(model: string): Model | undefined {
    return this.all.find((each) => each.id === model || each.alias === model);
  }

  private take(models: Models): void {
    this.models = models;
  }
}
