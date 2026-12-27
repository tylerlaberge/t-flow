import { realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';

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
    const [root, onDisk] = await Promise.all([this.onDisk(this.worktree), this.onDisk(path)]);
    return this.isWithin(root, onDisk);
  }

  /** True for a path under the root that is neither the root itself nor in a guarded folder. */
  private isWithin(root: string, path: string): boolean {
    const fromRoot = relative(root, path);
    if (fromRoot === '' || isAbsolute(fromRoot)) return false;
    const parts = fromRoot.split(sep);
    return parts[0] !== '..' && !parts.some((part) => GUARDED.has(part));
  }

  /**
   * Where a path is once links are followed. A file that is still to be written is not there
   * yet: its nearest folder that is gives the place, and the rest is taken as written.
   */
  private async onDisk(path: string): Promise<string> {
    try {
      return await realpath(path);
    } catch {
      const parent = dirname(path);
      return parent === path ? path : join(await this.onDisk(parent), basename(path));
    }
  }
}
