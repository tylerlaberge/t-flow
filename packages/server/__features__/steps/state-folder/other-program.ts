import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { expect } from 'vitest';

/** Listens, says what it is asked for, and answers as a T-Flow would that runs for the folder it is given. */
const PROGRAM = `
  const { createServer } = require('node:http');
  const [directory] = process.argv.slice(1);
  createServer((request, response) => {
    console.log(request.url);
    response.end(JSON.stringify({ directory, checks: [] }));
  }).listen(0, 'localhost', function () { console.log(this.address().port); });
`;
/** What the scenario itself asks it for, to know that it has said all that it was asked for before. */
const LAST = '/the-scenario-itself';

/** A program that is not T-Flow, and that no command of T-Flow has anything to do with. */
export class OtherProgram {
  private child: ChildProcess | null = null;
  private url = '';
  private readonly said: string[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Starts it, and gives the note by which it is the T-Flow of this folder. */
  async start(directory: string): Promise<string> {
    const child = spawn(process.execPath, ['-e', PROGRAM, directory], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    this.child = child;
    await this.world.closing.add(() => void child.kill('SIGKILL'));
    const [port] = await once(child.stdout, 'data');
    child.stdout.on('data', (chunk) => this.said.push(...String(chunk).trim().split('\n')));
    this.url = `http://localhost:${String(port).trim()}`;
    return JSON.stringify({ pid: child.pid, url: this.url, turnKey: 'x' });
  }

  get isRunning(): boolean {
    return this.child !== null && this.child.exitCode === null && this.child.signalCode === null;
  }

  /** All that it was asked for before now. */
  async wasAskedFor(): Promise<string[]> {
    await fetch(new URL(LAST, this.url));
    await expect.poll(() => this.said).toContain(LAST);
    return this.said.slice(0, this.said.indexOf(LAST));
  }
}
