import type { Usage } from '@t-flow/contract';
import type { ReachedLimit, Todo, ToolCallFinished, ToolCallStarted } from '../agent-runtime.js';

/** One look at what the agent's process has spent. */
export type UsageReading =
  /** One request to the model, while its turn still runs: its tokens, as far as they are known. */
  | { at: 'request'; request: string; inputTokens: number; outputTokens: number }
  /** The process's own running count, told when a turn ends. */
  | { at: 'turn-end'; count: Usage };

/**
 * One thing a Claude agent did or said, read from what Claude Code tells of it, in words T-Flow
 * has for it. Nothing of the Agent SDK's own shapes is left in a report.
 */
export type AgentReport =
  /** Claude Code does not have the session it was asked to go on from. It did nothing. */
  | { kind: 'has-no-session' }
  /** Claude Code began a turn, on this model. */
  | { kind: 'started'; model: string }
  /** Claude Code went over to another model by itself, for the rest of the session. */
  | { kind: 'changed-model'; model: string }
  | { kind: 'said'; text: string }
  | { kind: 'thought'; seconds: number; text: string | null }
  | { kind: 'tool-started'; call: ToolCallStarted }
  | { kind: 'tool-finished'; call: ToolCallFinished }
  /** Nothing can come of the call with this id any more: whatever made it is over. */
  | { kind: 'tool-cut-off'; call: string }
  | { kind: 'planned'; todos: Todo[] }
  | { kind: 'spent'; reading: UsageReading }
  /** How many commands and subagents of the agent's now run in the background. */
  | { kind: 'runs-behind'; count: number }
  /**
   * A turn of the agent's ended. `answered` are the ids of the messages the turn read;
   * `failure` says what went wrong, in words for a person, when the turn did not end well, and
   * `limit` is there when that was a limit of the plan.
   */
  | { kind: 'turn-ended'; answered: string[]; failure: string | null; limit?: ReachedLimit };

/** What reading one message of Claude Code's came to. */
export interface Reading {
  reports: AgentReport[];
  /** The ids of the tool calls the message makes, whether or not a report shows them. */
  calls: string[];
}
