import { access, lstat, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * The folder T-Flow keeps everything of the developer's in: `~/.t-flow`. Each test has one of its
 * own, in its temporary folder. No test reads or writes that of whoever runs the tests.
 */
export class TFlowHome {
  constructor(readonly directory: string) {}

  path(...segments: string[]): string {
    return join(this.directory, ...segments);
  }

  read(name: string): Promise<string> {
    return readFile(this.path(name), 'utf8');
  }

  async write(name: string, content: string): Promise<void> {
    await mkdir(dirname(this.path(name)), { recursive: true });
    await writeFile(this.path(name), content);
  }

  exists(name = '.'): Promise<boolean> {
    return pathExists(this.path(name));
  }

  /** Deletes a file or a folder of it, or all of it. */
  delete(name = '.'): Promise<void> {
    return rm(this.path(name), { recursive: true, force: true });
  }

  /** Every file and folder in it, and the folder itself as `.`, with who may use it: `600`. */
  async modes(): Promise<Record<string, string>> {
    return (await this.exists()) ? modesUnder(this.directory) : {};
  }
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** Every file and folder under a folder, and the folder itself as `.`, with who may use it: `600`. */
export async function modesUnder(folder: string): Promise<Record<string, string>> {
  const names = await readdir(folder, { recursive: true });
  const modes = ['.', ...names].map(async (name): Promise<[string, string]> => {
    const { mode } = await lstat(join(folder, name));
    return [name, (mode & 0o777).toString(8).padStart(3, '0')];
  });
  return Object.fromEntries(await Promise.all(modes));
}
