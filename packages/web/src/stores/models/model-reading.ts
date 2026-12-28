import type { ModelAsker, Work } from '@t-flow/contract';
import type { ModelsStore } from './models-store';

/** Who named the model, as it is said after the model's name. */
const NAMED_BY: Record<ModelAsker, string> = {
  you: 'picked for this work',
  flow: 'named by the flow',
  settings: 'named in settings.yaml',
};

/** What the models are called, for reading the model of a piece of work. */
export type ModelNames = Pick<ModelsStore, 'all' | 'default' | 'nameOf' | 'idOf'>;

/** The model of one piece of work: what its agent runs with, and why. */
export class ModelReading {
  constructor(
    private readonly work: Pick<Work, 'model' | 'state'>,
    private readonly models: ModelNames,
  ) {}

  /**
   * What the model is called. Until the agent has said which it runs with, it is the one it will
   * be started with. `null`: not known, as for work that was finished before models were kept.
   */
  get name(): string | null {
    const { running, asked } = this.work.model;
    const model = running ?? (this.isDone ? null : (asked ?? this.models.default));
    return model === null ? null : this.models.nameOf(model);
  }

  /** Who named it, or which one was asked for when the agent runs with another. */
  get why(): string {
    const { asked, askedBy } = this.work.model;
    if (asked !== null && this.runsWithAnother(asked)) {
      return `${this.models.nameOf(asked)} was asked for`;
    }
    return askedBy === null ? 'Claude Code’s default' : NAMED_BY[askedBy];
  }

  private get isDone(): boolean {
    return this.work.state === 'done';
  }

  private runsWithAnother(asked: string): boolean {
    const { running } = this.work.model;
    // Without the list there is no telling what a short name comes to.
    if (running === null || this.models.all.length === 0) return false;
    const id = this.models.idOf(asked);
    // A short name moves on to newer models. What it came to when the work was done is not known.
    if (id !== asked && this.isDone) return false;
    return id !== running;
  }
}
