/** The branch and the worktree of one piece of work, and the commit its branch was made from. */
export interface Workspace {
  branch: string;
  worktree: string;
  baseCommit: string;
}

/** What is spoken for by the work on the board, whether git knows of it now or not. */
export interface Claims {
  /** The branches of the unfinished work of this repository. */
  branches(): ReadonlySet<string>;
  /** The worktrees of all work, in whichever repository: theirs may go to one folder. */
  worktrees(): ReadonlySet<string>;
}

/** Where the agent of failed work finds itself when it is tried again. */
export type Workplace =
  /** In the worktree it was in, as far as is known. */
  | { kind: 'there' }
  /** In a worktree made anew. `leftAt`: the old one's files are still there. */
  | { kind: 'anew'; workspace: Workspace; leftAt: string | null }
  /** Nowhere: there is nothing to go on from. */
  | { kind: 'lost'; why: string };
