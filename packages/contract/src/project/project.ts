import type { Usage } from '../work/work.js';

export interface StartupCheck {
  id: 'agent' | 'github' | 'git' | 'limit';
  ok: boolean;
  text: string;
}

export interface Project {
  /** `owner/name` from the repository's GitHub remote, or the folder's name without one. */
  repository: string;
  directory: string;
  /** The branch new work starts from: the one checked out in the repository. */
  baseBranch: string;
  flowsFile: string;
  version: string;
  agents: { limit: number; running: number; queued: number };
  /** How many pieces of work wait on the human. */
  needsYou: number;
  checks: StartupCheck[];
  usageToday: Usage;
  /** When this server started. It tells one server from the next, for as long as each runs. */
  startedAt: string;
  /** Set when this server took over work that an earlier one left. */
  restored: { resumed: number; waitingOnYou: number; gatesOpen: number } | null;
}
