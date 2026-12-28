import type { HeavyCount } from '../work/heavy-command.js';
import type { Usage } from '../work/work.js';
import type { PlanUsage } from './plan-usage.js';
import type { ProjectTrust } from './trust.js';

export interface StartupCheck {
  id: 'agent' | 'github' | 'git' | 'limit';
  ok: boolean;
  text: string;
}

/**
 * What a real agent may do without asking the human: what Claude Code's auto mode lets through,
 * edits to its own files, nothing, or anything.
 */
export type AgentPermissions = 'auto' | 'accept-edits' | 'ask' | 'bypass';

/**
 * What the app's frame shows: the repository that was asked about, and what is true of the whole
 * board. A request that names no repository is about the only one there is. With several, or none,
 * everything of a repository is `null`.
 */
export interface Project {
  /** `owner/name` from the repository's GitHub remote, or the folder's name without one. */
  repository: string | null;
  directory: string | null;
  /** The branch new work starts from: the one checked out in the repository. */
  baseBranch: string | null;
  /** The flows file, as it is named to the developer: `~/.t-flow/flows.yaml`. */
  flowsFile: string;
  /** Where the flows file is on disk, as a whole path, whether it is there yet or not. */
  flowsPath: string;
  version: string;
  agents: { limit: number; running: number; queued: number };
  /** The setting in force: `bypass` only when whoever started the server allowed it. */
  permissions: AgentPermissions;
  trust: ProjectTrust | null;
  /** How many pieces of work wait on the human, of those that are not on hold. */
  needsYou: number;
  /** Those of the machine, and `git` of the repository. */
  checks: StartupCheck[];
  usageToday: Usage;
  /** What is used of the Claude plan's limits. `null` without a plan, as with an API key. */
  planUsage: PlanUsage | null;
  /** The heavy commands of every agent. `null`: the settings name none. */
  heavy: HeavyCount | null;
  /** When this server started. It tells one server from the next, for as long as each runs. */
  startedAt: string;
  /**
   * Set when this server took over work that an earlier one left. `lost`: how many agents could not go on,
   * since the worktree they were in is gone. Left out: there are none.
   */
  restored: { resumed: number; waitingOnYou: number; gatesOpen: number; lost?: number } | null;
}
