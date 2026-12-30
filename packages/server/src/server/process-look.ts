import { readdir, readlink } from 'node:fs/promises';
import { A_LOOK_MS, type Commands } from '../system/commands.js';
import { onDisk } from '../workspace/on-disk.js';

/** Where `lsof` is on a Mac and on most others, whatever the PATH says. */
const LSOF = ['/usr/sbin/lsof', '/usr/bin/lsof'];
/** A folder to run it in, which is there whatever became of the one that a command was typed in. */
const ALWAYS_THERE = '/';

/**
 * What a process has open, as the system says it. By that it is known whether a process is the server
 * that a note names. Where the system cannot be asked the answer is no: nobody is ended on a guess.
 */
export class ProcessLook {
  constructor(private readonly commands: Commands) {}

  /** Whether this very process has a file open. */
  async hasOpen(pid: number, file: string): Promise<boolean> {
    if (process.platform !== 'linux') return this.lsof(pid, file);
    const place = await onDisk(file);
    return (await this.openOf(pid)).includes(place);
  }

  private async lsof(pid: number, file: string): Promise<boolean> {
    for (const program of LSOF) {
      const args = ['-nP', '-t', '-a', '-p', String(pid), '--', file];
      const looked = await this.commands.run(program, args, {
        cwd: ALWAYS_THERE,
        within: A_LOOK_MS,
      });
      if (looked.ran) return looked.stdout.trim() === String(pid);
    }
    return false;
  }

  /** Everything a process has open, by what its links lead to. Nothing, for one of somebody else. */
  private async openOf(pid: number): Promise<string[]> {
    const folder = `/proc/${pid}/fd`;
    const names = await readdir(folder).catch(() => []);
    const found = names.map((name) => readlink(`${folder}/${name}`).catch(() => ''));
    return Promise.all(found);
  }
}
