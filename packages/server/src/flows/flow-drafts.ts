import type { DescribeFlow, FlowDraft } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import { Refusal } from '../errors/refusal.js';
import { FlowAnswer } from './flow-answer.js';
import { FlowRequest, type RefusedAnswer } from './flow-request.js';
import type { FlowsFile } from './flows-file.js';
import { LoneFlow } from './lone-flow.js';

/** How often Claude is asked for one flow, when what it writes is not one that T-Flow can run. */
const MOST_ANSWERS = 3;

/**
 * Has Claude write a flow from the human's description of it. What it writes is read by the rules
 * of the flows file, and goes back to it with every problem when it breaks one. A flow that holds
 * is a draft: the human sees it, and nothing is saved before they add it.
 */
export class FlowDrafts {
  constructor(
    private readonly runtime: Pick<AgentRuntime, 'write'>,
    private readonly flows: Pick<FlowsFile, 'current'>,
    /** The model the settings name for every agent, which also writes flows. `null`: none. */
    private readonly model: string | null,
  ) {}

  /**
   * `repository`: the name of the one the human asks from, for a flow that is to be for it alone. `null`:
   * they are in none. `until` is aborted when nobody waits for the draft any more.
   */
  async write(
    described: DescribeFlow,
    repository: string | null,
    until: AbortSignal,
  ): Promise<FlowDraft> {
    const { flows } = this.flows.current();
    const request = new FlowRequest(described, flows, repository);
    let refused: RefusedAnswer | null = null;
    for (let answers = 0; answers < MOST_ANSWERS; answers += 1) {
      const answer = await this.runtime.write(
        { text: request.text(refused), model: this.model },
        until,
      );
      const reading = LoneFlow.read(new FlowAnswer(answer).yaml);
      if (reading.valid) return reading.flow.draftAmong(flows);
      refused = { answer, problem: reading.problem };
    }
    throw new Refusal(
      'flow_not_written',
      'Claude did not write a flow that T-Flow can run. Try again, or describe it in other words.',
      refused?.problem.issues,
    );
  }
}
