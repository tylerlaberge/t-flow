import type { ClaudeConversation } from './claude-conversation.js';

/**
 * The Claude Code processes of the agents, for as long as each runs. What is true of the whole
 * account can be asked of any of them, which spares starting one only to ask.
 */
export class RunningProcesses {
  private readonly running = new Set<ClaudeConversation>();

  add(process: ClaudeConversation): void {
    this.running.add(process);
  }

  remove(process: ClaudeConversation): void {
    this.running.delete(process);
  }

  /** One that runs now, the newest, if any does. */
  get newest(): ClaudeConversation | undefined {
    return [...this.running].at(-1);
  }
}
