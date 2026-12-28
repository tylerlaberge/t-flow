import type { DescribeFlow, FlowDraft } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import { FlowDrawing } from '../flows/flow-drawing';
import type { LinkStore } from '../link/link-store';
import type { ModelsStore } from '../models/models-store';
import type { HereStore } from '../repositories/here-store';
import { FLOW_EXAMPLES, type FlowExample } from './flow-examples';

/** The most the server takes of a description, or of what to change. */
export const MOST_CHARACTERS = 4_000;

/** What went wrong, and each thing that was wrong with the flow, when that was it. */
export interface AddFlowProblem {
  message: string;
  issues: string[];
}

interface AddFlowStores {
  link: Pick<LinkStore, 'canAct'>;
  models: Pick<ModelsStore, 'nameOf'>;
  here: Pick<HereStore, 'naming'>;
}

/**
 * The Add a flow form. The human describes a flow, Claude writes it, and the form shows what it
 * wrote. The human has it changed, starts over, or adds it: nothing is saved before that, and a
 * draft that is left is gone.
 */
export class AddFlowStore {
  readonly examples = FLOW_EXAMPLES;
  isOpen = false;
  description = '';
  /** What Claude wrote last, for the human to look at. */
  draft: FlowDraft | null = null;
  /** What to change in the draft. */
  changes = '';
  isAdding = false;
  problem: AddFlowProblem | null = null;
  /** The request Claude is at work on, while it is: letting go of it ends the wait. */
  private asking: AbortController | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'draftFlow' | 'addFlow'>,
    private readonly stores: AddFlowStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  // Opening and shutting

  get canOpen(): boolean {
    return this.stores.link.canAct;
  }

  open(): void {
    if (this.isOpen || !this.canOpen) return;
    this.startOver();
    this.description = '';
    this.isOpen = true;
  }

  close(): void {
    this.stopAsking();
    this.isOpen = false;
  }

  /** A click beside the form shuts it, unless that would lose what Claude wrote or is writing. */
  leave(): void {
    if (this.draft === null && !this.isWriting) this.close();
  }

  // Describing the flow

  write(description: string): void {
    this.description = description;
  }

  /** An example takes the place of nothing, or of another example: never of the human's own words. */
  get canTakeExample(): boolean {
    const text = this.description.trim();
    return (
      !this.isWriting &&
      (text === '' || this.examples.some((example) => example.description === text))
    );
  }

  takeExample(example: FlowExample): void {
    if (this.canTakeExample) this.description = example.description;
  }

  get canAsk(): boolean {
    return this.canAct && this.description.trim() !== '';
  }

  /** Has Claude write the flow from the description. */
  async ask(): Promise<void> {
    if (this.canAsk) await this.askFor({ description: this.description.trim() });
  }

  // The flow Claude wrote

  get isWriting(): boolean {
    return this.asking !== null;
  }

  get drawing(): FlowDrawing | null {
    return this.draft && new FlowDrawing(this.draft.flow, this.stores.models);
  }

  writeChanges(changes: string): void {
    this.changes = changes;
  }

  get canRewrite(): boolean {
    return this.canAct && this.draft !== null && this.changes.trim() !== '';
  }

  /** Has Claude write the flow again, from the one there is and what to change in it. */
  async rewrite(): Promise<void> {
    if (!this.canRewrite || !this.draft) return;
    const { yaml } = this.draft;
    await this.askFor({
      description: this.description.trim(),
      revises: { yaml, changes: this.changes.trim() },
    });
  }

  /** Lets go of the draft, and goes back to the description it came from. */
  startOver(): void {
    this.stopAsking();
    this.draft = null;
    this.changes = '';
    this.problem = null;
  }

  get canAdd(): boolean {
    return this.canAct && this.draft !== null;
  }

  async add(): Promise<void> {
    if (!this.canAdd || !this.draft) return;
    this.adding(true);
    try {
      await this.api.addFlow({ yaml: this.draft.yaml });
      this.close();
    } catch (error) {
      this.wentWrong(error);
    } finally {
      this.adding(false);
    }
  }

  /** Command and Enter do what comes next: write it, change it when a change is typed, or add it. */
  goOn(): void {
    if (this.draft === null) void this.ask();
    else if (this.changes.trim() !== '') void this.rewrite();
    else void this.add();
  }

  /** One thing at a time, and only while there is a server to do it. */
  private get canAct(): boolean {
    return this.stores.link.canAct && !this.isWriting && !this.isAdding;
  }

  private async askFor(described: DescribeFlow): Promise<void> {
    const asking = new AbortController();
    this.asking = asking;
    this.problem = null;
    try {
      const draft = await this.api.draftFlow(described, asking.signal, this.stores.here.naming);
      if (!asking.signal.aborted) this.take(draft);
    } catch (error) {
      if (!asking.signal.aborted) this.wentWrong(error);
    }
  }

  private adding(isAdding: boolean): void {
    this.isAdding = isAdding;
    if (isAdding) this.problem = null;
  }

  private take(draft: FlowDraft): void {
    this.asking = null;
    this.draft = draft;
    this.changes = '';
  }

  private wentWrong(error: unknown): void {
    this.asking = null;
    this.problem =
      error instanceof ApiRefusal
        ? { message: error.message, issues: error.issues }
        : { message: 'The server could not be reached.', issues: [] };
  }

  private stopAsking(): void {
    this.asking?.abort();
    this.asking = null;
  }
}
