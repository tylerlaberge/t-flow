import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { Repository } from '../workspace/repository.js';

/** Far more than any settings file holds. What is larger was made to be hard to read. */
const MOST_BYTES = 1024 * 1024;

/** What a file of the repository says, in each version an agent may come to have. */
export interface FileFound {
  texts: string[];
  /** Why a version of it could not be read, when there is one that could not. */
  problem: string | null;
}

/** What it means that there is no such file: nothing to read, and nothing wrong. */
const MISSING = ['ENOENT', 'ENOTDIR'];

const nothing: FileFound = { texts: [], problem: null };
const said = (text: string): FileFound => ({ texts: [text], problem: null });
const refused = (problem: string): FileFound => ({ texts: [], problem });

/**
 * Reads files that the repository brings, as data and with care, since a stranger may have made
 * them: one may be a link to a device that never ends. Each is read twice, in the checkout and in
 * the last commit. An agent's worktree is made from the commit, and the checkout may differ.
 */
export class RepositoryFiles {
  constructor(private readonly repository: Pick<Repository, 'root' | 'git'>) {}

  /** A file, by its path from the top of the repository. */
  async read(path: string): Promise<FileFound> {
    const versions = await Promise.all([this.inCheckout(path), this.committed(path)]);
    return {
      texts: [...new Set(versions.flatMap((version) => version.texts))],
      problem: versions.find((version) => version.problem !== null)?.problem ?? null,
    };
  }

  private async inCheckout(path: string): Promise<FileFound> {
    const place = join(this.repository.root, path);
    try {
      const found = await stat(place);
      if (!found.isFile()) return refused('it is not a file');
      return found.size > MOST_BYTES
        ? refused('it is too large')
        : said(await readFile(place, 'utf8'));
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? String(error.code) : '';
      return MISSING.includes(code) ? nothing : refused('it cannot be opened');
    }
  }

  /** The file in the last commit. A link there is left aside: the checkout has followed it. */
  private async committed(path: string): Promise<FileFound> {
    const { git } = this.repository;
    const listed = await git.attempt('ls-tree', '-z', '-l', 'HEAD', '--', path);
    const [, blob, size] = /^100\d{3} blob (\w+) +(\d+)\t/.exec(listed.stdout) ?? [];
    if (listed.exitCode !== 0 || !blob) return nothing;
    if (Number(size) > MOST_BYTES) return refused('it is too large');
    const written = await git.attempt('cat-file', 'blob', blob);
    return written.exitCode === 0 ? said(written.stdout) : refused('it cannot be opened');
  }
}
