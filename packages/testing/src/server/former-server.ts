import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import type { TempProject } from '../project/temp-project.js';

const program = fileURLToPath(new URL('./former-server.mjs', import.meta.url));

/**
 * A server of an earlier version of T-Flow, which still runs for one repository when the developer
 * has a new version already. It left its note where that version did: in the repository's git folder.
 */
export class FormerServer {
  private constructor(
    private readonly process: ChildProcess,
    readonly url: string,
  ) {}

  static async startIn(project: TempProject): Promise<FormerServer> {
    const child = spawn(process.execPath, [program, project.directory], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const [printed] = await once(child.stdout, 'data');
    const url = String(printed).trim();
    const note = { pid: child.pid, url, turnKey: 'of-an-earlier-version' };
    await project.write('.git/t-flow/server.json', JSON.stringify(note));
    return new FormerServer(child, url);
  }

  get running(): boolean {
    return this.process.exitCode === null && this.process.signalCode === null;
  }

  /** The end of a test: it goes, if the test has not ended it. */
  shutDown(): void {
    if (this.running) this.process.kill('SIGKILL');
  }
}
