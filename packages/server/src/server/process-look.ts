import { readdir, readFile, readlink } from 'node:fs/promises';
import { A_LOOK_MS, type Commands } from '../system/commands.js';
import { onDisk } from '../workspace/on-disk.js';

/** Where `lsof` is on a Mac and on most others, whatever the PATH says. */
const LSOF = ['/usr/sbin/lsof', '/usr/bin/lsof'];
/**
 * A folder to run it in. That of the developer's T-Flow is not there yet when the first upgrade looks
 * for the server to end.
 */
const ALWAYS_THERE = '/';
/** The state of a socket that listens, as Linux writes it. */
const LISTENS = '0A';

/**
 * What a process has open, as the system says it. By that it is known whether a process is the server
 * that a note names. Where the system cannot be asked the answer is no: nobody is ended on a guess.
 */
export class ProcessLook {
  constructor(private readonly commands: Commands) {}

  /** Whether this very process listens on a port. */
  async listensOn(pid: number, port: string): Promise<boolean> {
    if (process.platform === 'linux') return this.hasSocketOn(pid, Number(port));
    return this.lsof(pid, `-iTCP:${port}`, '-sTCP:LISTEN');
  }

  /** Whether this very process has a file open. */
  async hasOpen(pid: number, file: string): Promise<boolean> {
    if (process.platform !== 'linux') return this.lsof(pid, '--', file);
    const place = await onDisk(file);
    return (await this.openOf(pid)).includes(place);
  }

  /** Asks whether the process has something open that fits all of this. */
  private async lsof(pid: number, ...fitting: string[]): Promise<boolean> {
    for (const program of LSOF) {
      const args = ['-nP', '-t', '-a', '-p', String(pid), ...fitting];
      const looked = await this.commands.run(program, args, {
        cwd: ALWAYS_THERE,
        within: A_LOOK_MS,
      });
      if (looked.ran) return looked.stdout.trim() === String(pid);
    }
    return false;
  }

  private async hasSocketOn(pid: number, port: number): Promise<boolean> {
    const open = new Set(await this.openOf(pid));
    const tables = await Promise.all(
      ['tcp', 'tcp6'].map((table) => readFile(`/proc/${pid}/net/${table}`, 'utf8').catch(() => '')),
    );
    return tables
      .flatMap((table) => table.split('\n').slice(1))
      .map((line) => line.trim().split(/\s+/))
      .some(([, local = '', , state, , , , , , inode]) => {
        const isOnPort = Number.parseInt(local.split(':')[1] ?? '', 16) === port;
        return state === LISTENS && isOnPort && open.has(`socket:[${inode}]`);
      });
  }

  /** Everything a process has open, by what its links lead to. Nothing, for one of somebody else. */
  private async openOf(pid: number): Promise<string[]> {
    const folder = `/proc/${pid}/fd`;
    const names = await readdir(folder).catch(() => []);
    const found = names.map((name) => readlink(`${folder}/${name}`).catch(() => ''));
    return Promise.all(found);
  }
}
