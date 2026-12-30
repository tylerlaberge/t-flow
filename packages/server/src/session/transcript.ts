import type { Attachment, Marker, Question } from '@t-flow/contract';
import type { Todo, ToolCallFinished, ToolCallStarted } from '../agents/agent-runtime.js';

/** A message of the human's as its agent reads it. */
export interface MessageRead {
  id: string;
  text: string;
  attachments: Attachment[];
}

/**
 * The transcript of one piece of work, to write to: everything its agent did and everything
 * that was said to it, a line at a time. Each line is stamped with where the work stands when
 * it is written.
 */
export abstract class Transcript {
  /** Where the work changed hands, or the system spoke. `handoff`: the handoff judged there. */
  abstract marker(marker: Marker, note?: string | null, handoff?: string | null): void;
  /** What T-Flow told the agent. */
  abstract instruction(text: string): void;
  /** A message of the human's, as the agent reads it. */
  abstract message(message: MessageRead): void;
  abstract text(text: string): void;
  abstract thinking(seconds: number, text: string | null): void;
  abstract todos(items: Todo[]): void;
  abstract toolStarted(call: ToolCallStarted): void;
  /** Rewrites the line of a tool call with how it ended. */
  abstract toolFinished(call: ToolCallFinished): void;
  /** Marks this tool call as cut off, unless it has ended. */
  abstract toolCutOff(call: string): void;
  abstract handoff(id: string, title: string): void;
  /** Writes a question the agent asks, and gives the id of its line. */
  abstract question(question: Question): string;
  /** Rewrites the line of a question with the human's answer. */
  abstract answered(entry: string, answer: string): void;
  /** Marks every tool call that is still running as cut off. */
  abstract interruptRunningTools(): void;
  /** Marks those of them as cut off that the agent made itself, and leaves its subagents' as they are. */
  abstract interruptOwnTools(): void;
  /**
   * The call that the agent itself is in the middle of, in a line: `Bash pnpm test`. `null`: it is in none,
   * whatever its subagents are doing. One that it waits for is a call of its own.
   */
  abstract runningTool(): string | null;
}
