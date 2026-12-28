import { isAbsolute, relative, sep } from 'node:path';
import { onDisk } from '../../workspace/on-disk.js';

/** Folders of a worktree that are not the work's to change unasked: git's own, and Claude Code's settings. */
const GUARDED = new Set(['.git', '.claude']);

/**
 * Says whether a path is a file of the work's own, inside its agent's worktree. A path is judged
 * twice: as it is written, and as it is on disk once links are followed, so that a link inside
 * the worktree cannot lead an unasked edit out of it.
 */
export class WorktreeBounds {
  constructor(private readonly worktree: string) {}

  async holds(path: string): Promise<boolean> {
    if (!isAbsolute(path) || !this.isWithin(this.worktree, path)) return false;
    const [root, place] = await Promise.all([onDisk(this.worktree), onDisk(path)]);
    return this.isWithin(root, place);
  }

  /** True for a path under the root that is neither the root itself nor in a guarded folder. */
  private isWithin(root: string, path: string): boolean {
    const fromRoot = relative(root, path);
    if (fromRoot === '' || isAbsolute(fromRoot)) return false;
    const parts = fromRoot.split(sep);
    return parts[0] !== '..' && !parts.some((part) => GUARDED.has(part));
  }
}
