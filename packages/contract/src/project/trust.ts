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

/** Whether the human trusts the repository. No agent runs in it, and nothing changes, until then. */
export interface ProjectTrust {
  isGiven: boolean;
  /** `null` once the trust is given: there is nothing left to decide. */
  brings: Brought | null;
}
