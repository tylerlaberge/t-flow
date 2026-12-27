/** What runs as an agent: Claude, or a puppet that a test drives. */
export type RuntimeName = 'claude' | 'puppet';

/**
 * What a real agent may do without asking the human: what Claude Code's auto mode lets through,
 * nothing, edits to its own files, or anything.
 */
export type Permissions = 'auto' | 'ask' | 'accept-edits' | 'bypass';

/** A repository's settings, with every default filled in. */
export interface Settings {
  agents: {
    runtime: RuntimeName;
    /** How many agents may run at once. */
    limit: number;
    /** The model a Claude agent uses. `null`: the one Claude Code picks. */
    model: string | null;
    permissions: Permissions;
  };
  worktrees: {
    /** The folder each piece of work gets its worktree under, as a whole path. */
    directory: string;
  };
}
