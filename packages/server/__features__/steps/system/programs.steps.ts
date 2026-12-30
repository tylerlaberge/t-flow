import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ChildProcessCommands } from '../../../src/system/child-process-commands.js';
import type { CommandResult } from '../../../src/system/commands.js';

// The programs that T-Flow runs, and the threads that a program begins with. All of it runs for real, in folders
// of the scenario's own.

const run = promisify(execFile);

/** A folder that is gone once the scenario is over. */
async function newFolder(world: TFlowWorld): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 't-flow-programs-'));
  await world.closing.add(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

class Ran {
  result: CommandResult | null = null;
  seconds = 0;

  async program(command: string, cwd = tmpdir(), withinSeconds = 5): Promise<void> {
    const [name = '', ...args] = command.split(' ');
    const began = performance.now();
    this.result = await new ChildProcessCommands().run(name, args, {
      cwd,
      within: withinSeconds * 1_000,
    });
    this.seconds = (performance.now() - began) / 1_000;
  }
}

When('T-Flow runs the program {string}', (world: TFlowWorld, command: string) =>
  world.its(Ran).program(command),
);

When(
  'T-Flow runs {string} in a folder that has been deleted',
  async (world: TFlowWorld, command: string) => {
    const folder = await newFolder(world);
    await rm(folder, { recursive: true });
    await world.its(Ran).program(command, folder);
  },
);

When(
  'T-Flow runs a program that takes {int} seconds, and gives it {float} seconds',
  (world: TFlowWorld, takes: number, given: number) =>
    world.its(Ran).program(`sleep ${takes}`, tmpdir(), given),
);

Then('the program did not run', (world: TFlowWorld) => {
  expect(world.its(Ran).result).toEqual({ ran: false });
});

Then('the program ran, and failed', (world: TFlowWorld) => {
  const { result } = world.its(Ran);
  expect(result).toMatchObject({ ran: true, exitCode: expect.any(Number) });
  expect(result).not.toMatchObject({ exitCode: 0 });
});

Then('the program has failed with the exit code {int}', (world: TFlowWorld, exitCode: number) => {
  expect(world.its(Ran).result).toMatchObject({ ran: true, exitCode });
});

Then('T-Flow waited for less than {int} seconds', (world: TFlowWorld, seconds: number) => {
  expect(world.its(Ran).seconds).toBeLessThan(seconds);
});

// The threads of a program

const THREADS = new URL('../../../bin/threads.js', import.meta.url).href;
/** It would read the file at some time if the reads that hang came to an end, which they do not. */
const GIVES_UP_AFTER_MS = 1_500;

/** Opening a pipe that nobody writes to never ends, just as a read of a disk that does not answer. */
const readerWith = (pipes: number) => `
  import '${THREADS}';
  import { open, readFile } from 'node:fs/promises';
  for (let nth = 0; nth < ${pipes}; nth += 1) void open('pipe-' + nth, 'r').catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 100));
  const late = new Promise((resolve) => setTimeout(resolve, ${GIVES_UP_AFTER_MS}, null));
  const read = await Promise.race([readFile('file', 'utf8'), late]);
  console.log(JSON.stringify({ read, threads: process.env.UV_THREADPOOL_SIZE ?? null }));
  process.kill(process.pid, 'SIGKILL');
`;

class Reader {
  folder = '';
  /** `read`: `null` when it had to wait for the reads that hang. `threads`: what its own programs hear. */
  said: { read: string | null; threads: string | null } | null = null;
}

Given(
  'a program that begins as T-Flow does, and then has {int} reads that never end',
  async (world: TFlowWorld, count: number) => {
    const reader = world.its(Reader);
    reader.folder = await newFolder(world);
    const pipes = Array.from({ length: count }, (_, nth) => join(reader.folder, `pipe-${nth}`));
    await run('mkfifo', pipes);
    await writeFile(join(reader.folder, 'reader.mjs'), readerWith(count));
  },
);

When('it reads a file that holds {string}', async (world: TFlowWorld, text: string) => {
  const reader = world.its(Reader);
  await writeFile(join(reader.folder, 'file'), text);
  const { UV_THREADPOOL_SIZE: _, ...env } = process.env;
  // It ends itself by a signal, since a read that hangs keeps a program from ending.
  const { stdout } = await run(process.execPath, ['reader.mjs'], { cwd: reader.folder, env }).catch(
    (ended: { stdout: string }) => ended,
  );
  reader.said = JSON.parse(stdout);
});

Then(
  'it has read {string} within {float} seconds',
  (world: TFlowWorld, text: string, seconds: number) => {
    expect(seconds * 1_000).toBe(GIVES_UP_AFTER_MS);
    expect(world.its(Reader).said?.read).toBe(text);
  },
);

Then('it does not pass on to what it starts how many threads it has', (world: TFlowWorld) => {
  expect(world.its(Reader).said).toMatchObject({ threads: null });
});
