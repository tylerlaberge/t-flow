import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { HomeLock } from '../../../src/server/home-lock.js';

/** A server that asked for the lock of the home folder, and whether it has it. */
export interface Server {
  readonly hasTheLock: boolean;
  /** Ends its hold on the lock: it lets go, or is killed where it is a program of its own. */
  end(): Promise<void>;
}

/** The lock as it was built, since a program of its own cannot load the source. */
export const BUILT_LOCK = new URL('../../../dist/server/home-lock.js', import.meta.url).href;

/** A program that asks for T-Flow's own lock, says whether it has it, and lives on. */
const PROGRAM = `
  const [, lock, file] = process.argv;
  const { HomeLock } = await import(lock);
  const held = HomeLock.take(file);
  console.log(held ? 'has it' : 'has it not');
  setInterval(() => held, 1000);
`;

/** The servers of a scenario that ask for the lock of one home folder. */
export class Servers {
  /** The one the scenario began with. */
  first: Server | null = null;
  /** The one that asked last. */
  last: Server | null = null;
  /** Those that asked in the same instant. */
  atOnce: Server[] = [];
  private file: Promise<string> | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** The file that the lock is on. */
  place(): Promise<string> {
    this.file ??= this.makeFolder();
    return this.file;
  }

  /** A server in this process asks for the lock, as T-Flow does. */
  async asks(): Promise<Server> {
    let lock = HomeLock.take(await this.place());
    const server = {
      hasTheLock: lock !== null,
      end: async () => {
        lock?.release();
        lock = null;
      },
    };
    await this.world.closing.add(server.end);
    return server;
  }

  /** A server that is a program of its own asks for the lock. */
  async asksAsAProgram(): Promise<Server> {
    const asked = ['--no-warnings', '--input-type=module', '-e', PROGRAM, BUILT_LOCK];
    const program = spawn(process.execPath, [...asked, await this.place()]);
    await this.world.closing.add(() => kill(program));
    const [said] = await once(program.stdout, 'data');
    return { hasTheLock: String(said).trim() === 'has it', end: () => kill(program) };
  }

  private async makeFolder(): Promise<string> {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-lock-'));
    await this.world.closing.add(() => rm(folder, { recursive: true, force: true }));
    return join(folder, 'server.lock');
  }
}

async function kill(program: ChildProcessWithoutNullStreams): Promise<void> {
  if (program.exitCode !== null || program.signalCode !== null) return;
  program.kill('SIGKILL');
  await once(program, 'exit');
}
