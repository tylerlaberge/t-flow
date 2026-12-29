import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** A worktree on the disk, a folder beside it, and what T-Flow makes of a path that an agent wants to change. */
export class Folders {
  isOfTheWork: boolean | null = null;
  private made: Promise<string> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** A path as a scenario writes it: `{worktree}/src`. */
  async place(path: string): Promise<string> {
    this.made ??= this.make();
    const root = await this.made;
    return path
      .replace('{worktree}', join(root, 'worktree'))
      .replace('{elsewhere}', join(root, 'elsewhere'));
  }

  async write(path: string): Promise<void> {
    const file = await this.place(path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, '');
  }

  /** The real path, as T-Flow has it: on macOS the temporary folder is behind a link. */
  private async make(): Promise<string> {
    const root = await realpath(await mkdtemp(join(tmpdir(), 't-flow-files-')));
    await this.world.closing.add(() => rm(root, { recursive: true, force: true }));
    return root;
  }
}
