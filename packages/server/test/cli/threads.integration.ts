import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, expect } from 'vitest';

const run = promisify(execFile);
const threads = new URL('../../bin/threads.js', import.meta.url).href;

/** Has this many reads hang, as a network drive does that lost its network, and tries to read a file. */
const READER = `
  import { open, readFile } from 'node:fs/promises';
  for (let nth = 0; nth < 12; nth += 1) void open('pipe-' + nth, 'r').catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 100));
  const read = readFile('file', 'utf8');
  const late = new Promise((resolve) => setTimeout(() => resolve('it waits for them'), 1500));
  console.log(await Promise.race([read, late]), process.env.UV_THREADPOOL_SIZE);
  process.kill(process.pid, 'SIGKILL');
`;

const test = base.extend<{ folder: string }>({
  folder: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-threads-'));
    for (let nth = 0; nth < 12; nth += 1) await run('mkfifo', [join(folder, `pipe-${nth}`)]);
    await writeFile(join(folder, 'file'), 'it is read');
    await use(folder);
    await rm(folder, { recursive: true, force: true });
  },
});

test('disks that do not answer leave T-Flow able to read the files on the others', async ({
  folder,
}) => {
  await writeFile(join(folder, 'reader.mjs'), `import '${threads}';\n${READER}`);
  const { UV_THREADPOOL_SIZE: _, ...env } = process.env;

  // It ends itself by a signal, since a read that hangs keeps a program from ending.
  const { stdout } = await run(process.execPath, ['reader.mjs'], { cwd: folder, env }).catch(
    (ended: { stdout: string }) => ended,
  );

  // What agents run in their shells is not told of it.
  expect(stdout.trim()).toBe('it is read undefined');
}, 10_000);
