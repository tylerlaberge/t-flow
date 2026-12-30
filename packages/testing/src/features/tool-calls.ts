import type { DataTable } from 'quickpickle';
import type { RunningTool, ToolCall, ToolOutcome } from '../agent/puppet-agent.js';
import type { TFlowWorld } from './t-flow-world.js';

/** A tool call as a scenario writes it, and as T-Flow shows it: `Bash pnpm lint`. */
export function toolCallIn(written: string): Omit<ToolCall, 'inside'> {
  const [tool = '', ...title] = written.split(' ');
  if (title.length === 0) {
    throw new Error(`"${written}" is no tool call: write its tool and what it is called with.`);
  }
  return { tool, title: title.join(' ') };
}

/** How a tool call ended, as a scenario writes it: a row each for its result and its output. */
export function outcomeIn(table: DataTable): ToolOutcome {
  const outcome: ToolOutcome = {};
  for (const [what, value = ''] of table.raw()) {
    if (what === 'result' || what === 'output') outcome[what] = value;
    else throw new Error(`A tool call does not end with "${what}".`);
  }
  return outcome;
}

/** The tool calls that agents make in a scenario. "That tool call" is the one that was started last. */
export class ToolCalls {
  private readonly running = new Map<string, RunningTool>();
  private last: string | null = null;
  /** The subagent that went on in the background last. The call that started it has ended. */
  private subagent: RunningTool | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Has the agent start a call and leave it running, inside another that runs if `inside` names one. */
  start(written: string, inside?: string): Promise<void> {
    return this.startInside(inside === undefined ? undefined : this.called(inside), written);
  }

  /** Has the agent start a subagent in the background. Claude Code ends such a call at once. */
  async startBehind(written: string): Promise<void> {
    await this.start(written);
    this.subagent = this.called(written);
    await this.finish({}, written);
  }

  /** Has the subagent in the background start a call and leave it running. */
  startBySubagent(written: string): Promise<void> {
    if (this.subagent === null)
      throw new Error('No step before this one starts a subagent in the background.');
    return this.startInside(this.subagent, written);
  }

  /** Has the agent make a call from start to end. */
  async make(written: string, outcome: ToolOutcome = {}, inside?: string): Promise<void> {
    await this.start(written, inside);
    await this.finish(outcome, written);
  }

  async finish(outcome: ToolOutcome = {}, written = this.last): Promise<void> {
    if (written === null) throw new Error('No step before this one starts a tool call.');
    await this.called(written).finishes(outcome);
    this.running.delete(written);
  }

  /** Has Claude Code say that this call can get no result any more. */
  cutOff(written: string): Promise<void> {
    return this.called(written).isCutOff();
  }

  private async startInside(inside: RunningTool | undefined, written: string): Promise<void> {
    const { agents } = await this.world.tFlow();
    const running = await agents.of(this.world.work).starts({ ...toolCallIn(written), inside });
    this.running.set(written, running);
    this.last = written;
  }

  private called(written: string): RunningTool {
    const call = this.running.get(written);
    if (!call) throw new Error(`No tool call "${written}" is running.`);
    return call;
  }
}
