import type { Flow, FlowDraft } from '@t-flow/testing/api/types';
import { FlowsFileBefore } from '@t-flow/testing/features/flows-file-before';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** How the human describes a flow where a scenario does not care. */
export const ANY_FLOW = 'A bug fix. I look the fix over.';

/** The flow that a scenario has Claude write, and what became of it. */
export class Drafts {
  private description = ANY_FLOW;
  private drafted: FlowDraft | null = null;
  private lastAdded: Flow | null = null;
  /** A request that Claude is still at work on. */
  private asking: { answer: Promise<FlowDraft>; gone: AbortController } | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** The draft that the human has: what Claude wrote last. */
  get draft(): FlowDraft {
    if (this.drafted === null) throw new Error('No step before this one had Claude write a flow.');
    return this.drafted;
  }

  /** The flow that was added last, as the answer to the adding has it. */
  get added(): Flow {
    if (this.lastAdded === null) throw new Error('No step before this one added a flow.');
    return this.lastAdded;
  }

  async describe(description = ANY_FLOW): Promise<FlowDraft> {
    await this.world.its(FlowsFileBefore).note();
    const { api } = await this.world.tFlow();
    this.description = description;
    this.drafted = await api.draftFlow({ description });
    return this.drafted;
  }

  async change(changes: string): Promise<FlowDraft> {
    const { api } = await this.world.tFlow();
    const revises = { yaml: this.draft.yaml, changes };
    this.drafted = await api.draftFlow({ description: this.description, revises });
    return this.drafted;
  }

  /** Adds the draft, or this text in its place. */
  async add(yaml = this.draft.yaml): Promise<Flow> {
    await this.world.its(FlowsFileBefore).note();
    const { api } = await this.world.tFlow();
    this.lastAdded = await api.addFlow({ yaml });
    return this.lastAdded;
  }

  /** Describes a flow, and does not wait until it is written. */
  async beginToAsk(): Promise<void> {
    const { api } = await this.world.tFlow();
    const gone = new AbortController();
    const answer = api.draftFlow({ description: ANY_FLOW }, gone.signal);
    // Whoever waits for the answer hears of a failure. Until then nobody does, and that is no error.
    answer.catch(() => undefined);
    this.asking = { answer, gone };
    await this.world.closing.add(() => gone.abort());
  }

  async waitForClaude(): Promise<void> {
    if (this.asking === null) throw new Error('Nobody waits for Claude.');
    this.drafted = await this.asking.answer;
  }

  goAway(): void {
    if (this.asking === null) throw new Error('Nobody waits for Claude.');
    this.asking.gone.abort();
  }
}
