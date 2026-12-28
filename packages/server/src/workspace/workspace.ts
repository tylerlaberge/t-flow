/** The branch and the worktree of one piece of work, and the commit its branch was made from. */
export interface Workspace {
  branch: string;
  worktree: string;
  baseCommit: string;
}
