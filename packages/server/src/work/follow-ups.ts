import type { Answer } from '@t-flow/contract';
import type { Instruction, KeptQuestion, MessageForAgent } from '../agents/agent-runtime.js';
import type { Workspace } from '../workspace/workspace.js';

/** Something to tell the agent of a piece of work, or to have it do. */
export type AgentOrder =
  | { kind: 'instruct'; work: string; instruction: Instruction }
  | { kind: 'tell'; work: string; message: MessageForAgent }
  | { kind: 'answer'; work: string; question: KeptQuestion; answer: Answer }
  | { kind: 'interrupt'; work: string }
  | { kind: 'dismiss'; work: string };

/** What a move leaves to be done once it is saved. */
export type FollowUp =
  | AgentOrder
  | { kind: 'release-worktree'; work: string; workspace: Workspace; discardBranch: boolean }
  | { kind: 'discard-files'; work: string; files: string[] };

/**
 * What must be done in one repository once a move is saved, in the order it was decided. The rules
 * of the work decide what follows; they never reach an agent, a worktree or a file themselves.
 */
export class FollowUps {
  private readonly decided: FollowUp[] = [];

  add(followUp: FollowUp): void {
    this.decided.push(followUp);
  }

  get all(): readonly FollowUp[] {
    return this.decided;
  }
}
