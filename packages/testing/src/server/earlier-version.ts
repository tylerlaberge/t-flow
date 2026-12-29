import { execFile } from 'node:child_process';
import { mkdir, readFile, symlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

const packed = fileURLToPath(new URL('../../fixtures/earlier-version.tgz', import.meta.url));
const installed = fileURLToPath(new URL('../../../../node_modules/', import.meta.url));

/**
 * Installs the last version of T-Flow that ran a server and kept a board for each repository, as it was
 * built: the server and the contract, without the app. Gives its `t-flow` command, for a test to type as
 * a developer did.
 */
export async function installEarlierVersionIn(folder: string): Promise<string> {
  await mkdir(folder, { recursive: true });
  await run('tar', ['-xzf', packed, '-C', folder]);
  const server = join(folder, 'packages/server');
  const { dependencies } = JSON.parse(await readFile(join(server, 'package.json'), 'utf8'));
  for (const name of Object.keys(dependencies)) {
    const isItsOwn = name === '@t-flow/contract';
    const place = join(folder, 'node_modules', name);
    await mkdir(dirname(place), { recursive: true });
    // What else it depends on is what the version of today does.
    await symlink(isItsOwn ? join(folder, 'packages/contract') : join(installed, name), place);
  }
  return join(server, 'bin/t-flow.js');
}
