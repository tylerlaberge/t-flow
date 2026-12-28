/** What a repository brings that the human should know of before they trust it. */
export interface Brought {
  /** What Claude Code runs by itself at an event of a session, as the repository's settings say. */
  hooks: { file: string; event: string; runs: string }[];
  /** The programs Claude Code starts, or the addresses it calls, as each session begins. */
  mcpServers: { file: string; name: string; runs: string }[];
  /** What else the repository sets of Claude Code, by name. Some of it may run commands too. */
  otherSettings: { file: string; names: string[] }[];
  /** The folder of the agents' worktrees, when the settings put it outside the repository. */
  worktreesOutside: string | null;
  /** The files that could not be read, so that nothing is known of what they bring. */
  unreadable: { file: string; why: string }[];
}

/** A repository of the board that another one may be a new copy of, since its own copy is gone. */
export interface KnownAs {
  id: string;
  name: string;
  /** Where its copy was. */
  directory: string;
  /** How much of its work is unfinished. */
  unfinished: number;
}

/** Whether the human trusts the repository. No agent runs in it, and nothing changes, until then. */
export interface ProjectTrust {
  isGiven: boolean;
  /** `null` once the trust is given: there is nothing left to decide. */
  brings: Brought | null;
  /**
   * The repository this one may be, come back in a new copy. Whoever made the copy can have it look like
   * that, so only the human can say so. Left out: there is none.
   */
  knownAs?: KnownAs;
}

/** What the human says when they trust a repository. */
export interface TrustAnswer {
  /** The id of the repository that it is, come back. Left out: it is one of its own. */
  as?: string;
}
