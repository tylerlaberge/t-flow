import type { Work } from '@t-flow/testing/api/types';

/** The worktree of a piece of work, by its whole path. */
export function placeOf({ title, worktree }: Work): string {
  if (worktree === null) throw new Error(`The work "${title}" has no worktree.`);
  return worktree;
}
