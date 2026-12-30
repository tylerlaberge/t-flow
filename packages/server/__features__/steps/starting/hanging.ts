import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { ServerKey } from '../../../src/access/server-key.js';
import { BUILT_LOCK } from './servers.js';

/** Takes T-Flow's own lock, says where it listens, and answers nobody who asks it something there. */
const PROGRAM = `
  const [, lock, file] = process.argv;
  const { createServer } = await import('node:http');
  const { HomeLock } = await import(lock);
  globalThis.held = HomeLock.take(file);
  if (held === null) throw new Error('Somebody else has the lock.');
  createServer(() => {}).listen(0, 'localhost', function () { console.log(this.address().port); });
`;

/** A program that a scenario started, and ends. */
class Program {
  private constructor(private readonly child: ChildProcess) {}

  static async start(world: TFlowWorld, program: string, args: string[]) {
    const child = spawn(program, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    await world.closing.add(() => void child.kill('SIGKILL'));
    await once(child, 'spawn');
    return { program: new Program(child), said: child.stdout };
  }

  get pid(): number {
    if (this.child.pid === undefined) throw new Error('The program did not start.');
    return this.child.pid;
  }

  get isRunning(): boolean {
    return this.child.exitCode === null && this.child.signalCode === null;
  }
}

/** A T-Flow that has the lock of the home folder, and a note there, and does not answer. */
export class Hanging {
  private hung: Program | null = null;
  private other: Program | null = null;
  private url = '';

  constructor(private readonly world: TFlowWorld) {}

  /** `noted`: whether the note names it, or another program that runs. */
  async start(noted: 'itself' | 'another program'): Promise<void> {
    const { home } = (await this.world.repository()).project;
    const typed = ['--no-warnings', '--input-type=module', '-e', PROGRAM];
    const args = [...typed, BUILT_LOCK, home.path('server.lock')];
    const { program, said } = await Program.start(this.world, process.execPath, args);
    this.hung = program;
    const [port] = await once(said, 'data');
    this.url = `http://localhost:${String(port).trim()}`;
    if (noted === 'another program') {
      this.other = (await Program.start(this.world, 'sleep', ['600'])).program;
    }
    await home.write('key', `${ServerKey.random().text}\n`);
    await home.write(
      'server.json',
      JSON.stringify({ pid: this.noted.pid, url: this.url, turnKey: 'x' }),
    );
  }

  /** The words of a scenario, with the address and the process that is noted in their places. */
  filledIn(words: string): string {
    return words.replaceAll('{address}', this.url).replaceAll('{process}', String(this.noted.pid));
  }

  get isRunning(): boolean {
    return this.itself.isRunning;
  }

  get isOtherRunning(): boolean {
    return this.other?.isRunning ?? false;
  }

  private get noted(): Program {
    return this.other ?? this.itself;
  }

  private get itself(): Program {
    if (this.hung === null) throw new Error('No step before this one has a T-Flow that hangs.');
    return this.hung;
  }
}
