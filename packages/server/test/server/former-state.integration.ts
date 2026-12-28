import { execFile } from 'node:child_process';
import { access, chmod, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import { FormerState } from '../../src/server/former-state.js';
import { StateFolder } from '../../src/server/state-folder.js';
import { TFlowFolder } from '../../src/server/t-flow-folder.js';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { Repository } from '../../src/workspace/repository.js';

const run = promisify(execFile);

/** Any commit's name: git takes one for a repository within a repository without looking for it. */
const SOME_COMMIT = '1234567890123456789012345678901234567890';

/** A repository with a `.t-flow/state` folder in its checkout, in a folder with an awkward name. */
class Checkout {
  private constructor(
    private readonly folder: string,
    private readonly root: string,
  ) {}

  static async make(): Promise<Checkout> {
    const folder = await realpath(await mkdtemp(join(tmpdir(), "t-flow it's ")));
    const checkout = new Checkout(folder, join(folder, 'switchyard'));
    await mkdir(join(checkout.root, '.t-flow', 'state'), { recursive: true });
    await writeFile(join(checkout.root, '.t-flow', 'state', 't-flow.db'), '');
    await checkout.git('init', '--quiet');
    return checkout;
  }

  /** Makes git track a path, whatever the disk has under it: a file, or a whole repository. */
  async tracks(path: string, kind: 'file' | 'repository' = 'file'): Promise<void> {
    const mode = kind === 'file' ? '100644' : '160000';
    await this.git('update-index', '--add', '--cacheinfo', `${mode},${SOME_COMMIT},${path}`);
  }

  /** Why T-Flow does not start here. */
  async refusal(): Promise<string> {
    const repository = await Repository.open(new ChildProcessCommands(), this.root);
    const state = new StateFolder(repository.gitFolder);
    const former = new FormerState(
      repository,
      new TFlowFolder(repository.root),
      state,
      '~/.t-flow',
    );
    return former.check(false).then(
      () => 'It starts.',
      (error: Error) => error.message,
    );
  }

  /** Types the line of a refusal that begins so. */
  async types(refusal: string, beginning: string): Promise<void> {
    const line = refusal.split('\n').find((told) => told.trimStart().startsWith(beginning));
    await run('/bin/sh', ['-c', line ?? 'exit 1']);
  }

  async has(path: string): Promise<boolean> {
    return access(join(this.root, path)).then(
      () => true,
      () => false,
    );
  }

  /** Closes a folder, to its owner as well. */
  close(path: string): Promise<void> {
    return chmod(join(this.root, path), 0o000);
  }

  open(path: string): Promise<void> {
    return chmod(join(this.root, path), 0o700);
  }

  remove(): Promise<void> {
    return rm(this.folder, { recursive: true, force: true });
  }

  private async git(...args: string[]): Promise<void> {
    await run('git', args, { cwd: this.root });
  }
}

const test = base.extend<{ checkout: Checkout }>({
  checkout: async ({}, use) => {
    const checkout = await Checkout.make();
    await use(checkout);
    await checkout.remove();
  },
});

const COMMITTED = 'was committed with the repository';
const EARLIER = 'is from an earlier version of T-Flow';

describe('a state folder in the checkout', () => {
  test('is from an earlier version when git tracks only its neighbors', async ({ checkout }) => {
    await checkout.tracks('.t-flow/flows.yaml');
    await checkout.tracks('.t-flow/statement.md');

    expect(await checkout.refusal()).toContain(EARLIER);
  });

  test('was committed when git tracks a file in it', async ({ checkout }) => {
    await checkout.tracks('.t-flow/state/t-flow.db');

    expect(await checkout.refusal()).toContain(`.t-flow/state ${COMMITTED}`);
  });

  test('was committed when git tracks it in another case, which many disks do not tell apart', async ({
    checkout,
  }) => {
    await checkout.tracks('.T-Flow/STATE/t-flow.db');

    expect(await checkout.refusal()).toContain(`.T-Flow/STATE ${COMMITTED}`);
  });

  test('was committed when .t-flow is a repository of its own', async ({ checkout }) => {
    await checkout.tracks('.t-flow', 'repository');

    expect(await checkout.refusal()).toContain(`.t-flow ${COMMITTED}`);
  });

  test('is not taken for none because of an error: a board would be begun beside it', async ({
    checkout,
  }) => {
    await checkout.close('.t-flow');

    expect(await checkout.refusal()).toContain('EACCES');

    await checkout.open('.t-flow');
    expect(await checkout.refusal()).toContain(EARLIER);
  });

  test('is moved by the command told, whatever the folder is called', async ({ checkout }) => {
    await checkout.types(await checkout.refusal(), 'mv ');

    expect(await checkout.has('.t-flow/state')).toBe(false);
    expect(await checkout.has('.git/t-flow/t-flow.db')).toBe(true);
    expect(await checkout.refusal()).toBe('It starts.');
  });
});
