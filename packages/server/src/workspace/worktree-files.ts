import { realpath, stat } from 'node:fs/promises';
import { basename, relative, resolve, sep } from 'node:path';
import { Refusal } from '../errors/refusal.js';

/** A file of a worktree that an agent named: what it is called and where its bytes are. */
export interface WorktreeFile {
  name: string;
  path: string;
}

/** Finds the files an agent names by their path in its worktree, and nothing outside it. */
export class WorktreeFiles {
  async find(worktree: string, pathInWorktree: string): Promise<WorktreeFile> {
    const named = resolve(worktree, pathInWorktree);
    if (!this.isInside(worktree, named)) throw this.outside(pathInWorktree);
    const real = await this.realPathOf(named, pathInWorktree);
    // A link inside the worktree may still lead out of it.
    if (!this.isInside(await realpath(worktree), real)) throw this.outside(pathInWorktree);
    if (!(await stat(real)).isFile()) throw this.notFound(pathInWorktree);
    return { name: basename(named), path: real };
  }

  private async realPathOf(path: string, asNamed: string): Promise<string> {
    try {
      return await realpath(path);
    } catch {
      throw this.notFound(asNamed);
    }
  }

  private isInside(folder: string, path: string): boolean {
    const fromFolder = relative(folder, path);
    return fromFolder !== '' && fromFolder !== '..' && !fromFolder.startsWith(`..${sep}`);
  }

  private outside(path: string): Refusal {
    return new Refusal('outside_worktree', `${path} is outside the agent's worktree.`);
  }

  private notFound(path: string): Refusal {
    return new Refusal('file_not_found', `There is no file ${path} in the agent's worktree.`);
  }
}
