import type { AgentPermissions } from '@t-flow/contract';

/** What runs as an agent: Claude, or a puppet that a test drives. */
export type RuntimeName = 'claude' | 'puppet';

/** What a real agent may do without asking the human. */
export type Permissions = AgentPermissions;

/** The commands that fill the machine, such as a build or a test suite. */
export interface HeavySetting {
  /** How many of them may run at once, over all agents. */
  limit: number;
  /** How each begins: a program, and any first arguments that make it heavy. `npm test`. */
  commands: string[];
}

/** The developer's settings, with every default filled in. They hold for every repository. */
export interface Settings {
  agents: {
    runtime: RuntimeName;
    /** How many agents may run at once. */
    limit: number;
    /** The model a Claude agent uses. `null`: the one Claude Code picks. */
    model: string | null;
    permissions: Permissions;
    /** `null`: no command is heavy, and none waits for another. */
    heavy: HeavySetting | null;
  };
  worktrees: {
    /**
     * The folder each piece of work gets its worktree under. One that is not a whole path is seen
     * from the top of the work's repository.
     */
    directory: string;
  };
}
