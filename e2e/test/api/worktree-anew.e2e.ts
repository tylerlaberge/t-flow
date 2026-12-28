import { rm } from 'node:fs/promises';
import type { Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { pathExists } from '../../testers/project/temp-project.js';

// The worktree of a piece of work can go while T-Flow is stopped or while it runs. Nothing is started
// over by itself. What you decide meanwhile is not lost: the agent hears it once it can go on.

/** Deletes the worktree of a piece of work, as somebody does who tidies up. */
const deleteWorktreeOf = (work: Work) => rm(work.worktree ?? '', { recursive: true });

test.describe('work at a gate, whose worktree was deleted meanwhile', () => {
  test('tells its agent what you said at the gate once it has a worktree again', async ({
    project,
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await deleteWorktreeOf(work);

    await api.approve(work.id, 'Use a token bucket.');
    await expect.poll(async () => (await api.work(work.id)).state).toBe('failed');
    await api.retry(work.id);

    const told = await agents.of(work).lastTold();
    expect(told).toContain('Your worktree was made anew');
    expect(told).toContain(
      'The human approved "Approve the plan", with this note: Use a token bucket.',
    );
    expect(told).toContain('Your step now: TDD · Write the tests first');
    await agents.of(work).says('Going on.');
    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      step: 'Write the tests first',
    });
  });
});

test.describe('work that is retried twice at the same moment', () => {
  test('gets one worktree, and is set going once', async ({ project, server, api, works }) => {
    const work = await works.addAt('Implement');
    await server.stop();
    await deleteWorktreeOf(work);
    await server.start();
    const { restored } = await api.project();
    expect(restored).toEqual({ resumed: 0, waitingOnYou: 0, gatesOpen: 0, lost: 1 });

    const retried = await Promise.allSettled([api.retry(work.id), api.retry(work.id)]);

    expect(retried.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    const { worktree, state } = await api.work(work.id);
    expect(state).toBe('working');
    expect(await project.worktrees()).toEqual([worktree]);
  });
});

test.describe('new work with the title of work whose branch is gone', () => {
  test('gets a branch of its own, so that the other can still go on from its', async ({
    project,
    server,
    api,
    works,
  }) => {
    const title = 'Rate-limit the events API per API key';
    const lost = await works.addAt('Implement', { description: title });
    await server.stop();
    await project.git('worktree', 'remove', '--force', lost.worktree ?? '');
    await project.git('branch', '--move', lost.branch, 'kept-elsewhere');
    await server.start();

    const added = await works.add(title);
    expect(added.branch).toBe(`${lost.branch}-2`);
    expect(added.worktree).not.toBe(lost.worktree);
    await api.retry(lost.id);
    expect((await api.work(lost.id)).failure).toContain(`The branch ${lost.branch} is gone too`);

    await project.git('branch', '--move', 'kept-elsewhere', lost.branch);
    await api.retry(lost.id);
    expect(await api.work(lost.id)).toMatchObject({ state: 'working', worktree: lost.worktree });
  });
});

test.describe('work whose worktree is gone', () => {
  test('gives its place to no other: taken off the board, it takes nobody’s worktree with it', async ({
    project,
    server,
    api,
    works,
  }) => {
    const lost = await works.addAt('Implement', { branch: 'fix/delivery-log' });
    await server.stop();
    await deleteWorktreeOf(lost);
    await server.start();
    // Another branch, whose worktree would be called the same.
    const other = await works.add('CSV export', { branch: 'fix-delivery/log' });

    await api.removeWork(lost.id);

    expect(other.worktree).not.toBe(lost.worktree);
    expect(await pathExists(other.worktree ?? '')).toBe(true);
    expect(await project.worktrees()).toEqual([other.worktree]);
  });
});
