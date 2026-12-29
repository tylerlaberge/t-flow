import type {
  Answer,
  ContextUsage,
  Flow,
  SentBack,
  Usage,
  WorkLink,
  WorkSource,
  WorkState,
} from '@t-flow/contract';
import type { Instruction, KeptQuestion } from '../agents/agent-runtime.js';

/** The question a piece of work waits on, and the line of its transcript that asks it, if one does. */
export interface OpenQuestion extends KeptQuestion {
  /** The id of the transcript entry that shows the question. `null`: the agent simply stopped. */
  entry: string | null;
  /** What the human answered, while the work waits for a place to go on with it. */
  answer?: Answer | undefined;
}

/** When a step began and was completed, in the current cycle. */
export interface StepTime {
  startedAt: string;
  endedAt: string | null;
}

/** Everything T-Flow keeps of one piece of work. */
export interface WorkRecord {
  id: string;
  /** The id of the repository it is in, for good. */
  repository: string;
  title: string;
  description: string;
  /** What the human added for the agent when adding the work. */
  note: string | null;
  source: WorkSource;
  /** What it came from, if that was a link, and what its agent handed over, each once. */
  links: WorkLink[];
  /** The flow as it was when the work was added. */
  flow: Flow;
  state: WorkState;
  cycle: number;
  /** Which step of the flow the work is on, counted from 0 in the flow's order. `null`: done. */
  position: number | null;
  /** The times of each step in this cycle, by its position. `null`: not started in this cycle. */
  stepTimes: (StepTime | null)[];
  sentBack: SentBack | null;
  /** The handoff the open gate judges, when the step before the gate was the agent's. */
  gateHandoff: string | null;
  question: OpenQuestion | null;
  /**
   * What its agent will be told once it has a place, while the work waits for one. Of any other work:
   * what its agent could not be told, and is once the work is tried again, resumed or taken up.
   */
  briefing: Instruction | null;
  /** What changed that its agent was not told of. It hears it with the next instruction. */
  notice: string | null;
  failure: string | null;
  /** The last thing its agent said on this step. */
  said: string | null;
  /** The tool call that is running, or that was when the server stopped: `Bash pnpm test`. */
  command: string | null;
  /** True once the work was picked up again after the server stopped. */
  resumed: boolean;
  /**
   * How its agent stands with a limit of the plan that is reached: refused, and waiting for the
   * reset, or trying all the same. `null`: neither.
   */
  planLimit: 'waits' | 'tries' | null;
  /** True while its agent holds a place that the human gave it beyond the limit. */
  overLimit: boolean;
  /** Its place in the queue: the lowest starts first. `null`: not queued. */
  queueTicket: number | null;
  branch: string;
  /** The commit its branch was made from. */
  baseCommit: string;
  worktree: string | null;
  /** The model the human picked for it, as it was written. `null`: they picked none. */
  modelPicked: string | null;
  /** The model its agent last said it runs with. `null`: not known yet. */
  modelRunning: string | null;
  usage: Usage;
  /** How full its agent's context was when the agent last said it. `null`: not known yet. */
  context: ContextUsage | null;
  /** What its agent's runtime needs to pick the agent up again after a restart. */
  agentReference: string | null;
  addedAt: string;
  doneAt: string | null;
  needsYouSince: string | null;
}
