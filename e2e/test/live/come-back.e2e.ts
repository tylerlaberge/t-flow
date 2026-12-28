import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../../testers/fixtures.js';

// A repository that was deleted and cloned again, at another place, with a real Claude agent. A puppet
// cannot say whether Claude Code finds the session of its agent from there, and so whether the agent
// still knows what it was told.

test.use({ agentRuntime: 'claude', flows: 'live.yaml', usualWorktrees: true });

const SLOW = { timeout: 200_000, intervals: [2_000] };

test('a real agent, whose repository came back somewhere else, goes on with what it knew', async ({
  project,
  server,
  api: before,
  others,
}) => {
  test.setTimeout(2 * SLOW.timeout);
  const work = await before.addWork({
    description:
      'Write a greeting\n\nRemember this for later, and write it in no file: the code word is PELICAN.',
  });
  await expect.poll(async () => (await before.work(work.id)).state, SLOW).toBe('waiting');
  const written = await before.work(work.id);
  await project.gitIn(written, 'add', '--all');
  await project.gitIn(written, 'commit', '--quiet', '--allow-empty', '--message', 'Greeting');
  await project.push();
  await server.stop();
  await project.deleteLocalCopy();

  const { api, server: now } = await others.startIn(
    await project.cloneFromRemote('work/switchyard'),
  );
  await api.in(now.openedIn ?? '').trust('switchyard');
  await api.requestChanges(
    work.id,
    'Write the code word I gave you at the start into code.txt. If you do not know it, write UNKNOWN.',
  );
  await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('failed');
  await api.retry(work.id);

  await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
  const { worktree } = await api.work(work.id);
  expect((await readFile(join(worktree ?? '', 'code.txt'), 'utf8')).trim()).toBe('PELICAN');
});
