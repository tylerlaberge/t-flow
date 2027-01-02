import { chmod } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given } from 'quickpickle';
import { filledIn } from '../starting/filled-in.js';
import { withKeys } from './with-keys.js';

// What has T-Flow fail. Each is a cause on the disk, as it may be at the human's.

/** git runs it at the end of every checkout, so as it makes a worktree too. What it prints is the error then. */
async function hookSays(world: TFlowWorld, words: string): Promise<void> {
  const { project } = await world.tFlow();
  const hook = '.git/hooks/post-checkout';
  await project.write(hook, `#!/bin/sh\ncat >&2 <<'END'\n${words}\nEND\nexit 1\n`);
  await chmod(project.path(hook), 0o755);
}

Given(
  'a hook of the repository that says {string}, and fails whenever git makes a worktree',
  async (world: TFlowWorld, words: string) => hookSays(world, await withKeys(world, words)),
);

/** With nothing between one time and the next. */
Given(
  'a hook of the repository that says {int} times {string}, and fails whenever git makes a worktree',
  async (world: TFlowWorld, times: number, words: string) =>
    hookSays(world, (await withKeys(world, words)).repeat(times)),
);

Given('T-Flow may not write in the folder {string}', async (world: TFlowWorld, folder: string) => {
  const place = await filledIn(world, folder);
  await chmod(place, 0o500);
  await world.closing.add(() => chmod(place, 0o700));
});
