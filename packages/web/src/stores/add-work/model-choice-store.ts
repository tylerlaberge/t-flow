import type { Flow } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { ModelsStore } from '../models/models-store';
import type { FlowChoiceStore } from './flow-choice-store';

/** A line of the list of models. */
export interface ModelOption {
  /** The model's id. Empty for the first line, which stands for picking none. */
  value: string;
  label: string;
}

/** Which model new work will run with: the flow's or the default, until the human picks one. */
export class ModelChoiceStore {
  /** The id of the model the human picked. Empty: none. */
  picked = '';

  constructor(
    private readonly models: Pick<ModelsStore, 'all' | 'default' | 'nameOf'>,
    private readonly flowChoice: Pick<FlowChoiceStore, 'flow'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** What picking none comes to, then every model there is. */
  get options(): ModelOption[] {
    return [
      { value: '', label: this.unpicked(this.flowChoice.flow) },
      ...this.models.all.map((model) => ({ value: model.id, label: model.name })),
    ];
  }

  /** What the picked model is good for, in a line. */
  get about(): string | null {
    return this.models.all.find((model) => model.id === this.picked)?.description ?? null;
  }

  pick(id: string): void {
    this.picked = id;
  }

  /** Back to none, for a form that opens afresh. */
  clear(): void {
    this.picked = '';
  }

  private unpicked(flow: Flow | null): string {
    if (flow?.model) return `The flow’s: ${this.models.nameOf(flow.model)}`;
    const fallback = this.models.default;
    return fallback === null ? 'Default' : `Default: ${this.models.nameOf(fallback)}`;
  }
}
