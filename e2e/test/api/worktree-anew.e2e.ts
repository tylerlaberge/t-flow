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

test.describe('a message to an agent whose work waits for you, and whose worktree was deleted', () => {
  test('has its worktree made anew, and the agent hears of that before it hears you', async ({
    project,
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await deleteWorktreeOf(work);

    const sent = await api.say(work.id, 'Why Redis?');
    await agents.of(work).says('Two servers would each keep a bucket of their own.');
    await agents.of(work).stops();

    expect(sent.state).toBe('delivered');
    const now = await api.work(work.id);
    expect(now).toMatchObject({ state: 'waiting', step: 'Approve the plan', failure: null });
    expect(await project.gitIn(now, 'log', '-1', '--format=%s')).toBe('Pin the limit');
    const told = await agents.of(work).lastTold();
    expect(told).toContain('Your worktree was made anew');
    expect(told).toContain('The work waits for the human now');
    expect(told).not.toContain('Your step now');
    expect(await agents.of(work).heard()).toEqual(['Why Redis?']);

    expect(await api.approve(work.id)).toMatchObject({
      state: 'working',
      step: 'Write the tests first',
    });
    await agents.of(work).says('Going on.');
    expect((await api.work(work.id)).state).toBe('working');
  });

  test('gets one worktree when two come at the same moment, and the agent hears both', async ({
    project,
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');
    await deleteWorktreeOf(work);

    await Promise.all([api.say(work.id, 'Why Redis?'), api.say(work.id, 'And why now?')]);

    const now = await api.work(work.id);
    expect(await project.worktrees()).toEqual([now.worktree]);
    expect((await agents.of(work).heard()).sort()).toEqual(['And why now?', 'Why Redis?']);
    const told = await agents.of(work).told();
    expect(told.filter((text) => text.includes('Your worktree was made anew'))).toHaveLength(1);
  });

  test('is refused with what is gone when there is no branch either, and nothing is made', async ({
    project,
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');
    await deleteWorktreeOf(work);
    await project.git('worktree', 'prune');
    await project.git('branch', '-D', work.branch ?? '');

    await expect(api.say(work.id, 'Why Redis?')).rejects.toThrow(
      `Its worktree is gone: ${work.worktree}. The branch ${work.branch} is gone too, so there is nothing to go on from.`,
    );

    expect((await api.work(work.id)).state).toBe('waiting');
    expect(await agents.of(work).heard()).toEqual([]);
    expect(await project.worktrees()).toEqual([]);
  });
});

test.describe('what you said to an agent whose worktree was deleted at that moment', () => {
  test('is not lost when it was an answer: the agent hears it with its question, once you retry', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks('Which key do I sign with?', ['KMS', 'Vault']);
    await deleteWorktreeOf(work);

    await api.answer(work.id, { option: 'KMS' });
    await expect.poll(async () => (await api.work(work.id)).state).toBe('failed');
    await api.retry(work.id);

    expect((await api.work(work.id)).state).toBe('working');
    const told = await agents.of(work).lastTold();
    expect(told).toContain('Your worktree was made anew');
    expect(told).toContain('Which key do I sign with?');
    expect(told).toContain('KMS');
  });

  test('is not lost when it was a message, whose file is still where the agent may read it', async ({
    api,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    await deleteWorktreeOf(work);

    const { id } = await api.upload(samples.log);
    await api.say(work.id, 'Mind this log.', { attachments: [id] });
    await expect.poll(async () => (await api.work(work.id)).state).toBe('failed');
    await api.retry(work.id);

    const told = await agents.of(work).lastTold();
    expect(told).toContain('Your worktree was made anew');
    expect(told).toContain('Mind this log.');
    const [, path = 'nowhere'] = told.match(/^- vitest-dlq\.log: (.+)$/m) ?? [];
    expect(await pathExists(path)).toBe(true);
  });

  test('is told once, and not again with whatever comes next', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await deleteWorktreeOf(work);
    await api.say(work.id, 'Mind the changelog.');
    await expect.poll(async () => (await api.work(work.id)).state).toBe('failed');
    await api.retry(work.id);

    await api.pause(work.id);
    await api.resume(work.id);

    const told = await agents.of(work).told();
    expect(told.filter((text) => text.includes('Mind the changelog.'))).toHaveLength(1);
  });
});

test.describe('an agent whose session is gone, while its work waits for you', () => {
  test('is told the work anew, and that it waits for you: your step is not given to it', async ({
    server,
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Merge');
    await server.restart();

    await api.say(work.id, 'Is the changelog in it?');
    await agents.of(work).startsOver();

    const told = await agents.of(work).lastTold();
    expect(told).toContain('You take over work that was begun in another session');
    expect(told).toContain(work.title);
    expect(told).toContain('The work waits for the human now, at "Merge · Merge"');
    expect(told).not.toContain('Your step now');
  });
});

test.describe('work whose agent had another branch checked out, when its worktree was deleted', () => {
  test('goes on from its own branch when you retry', async ({ project, server, api, works }) => {
    const work = await works.addAt('Implement');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await project.gitIn(work, 'checkout', '--quiet', '-b', 'try-it');
    await server.stop();
    await deleteWorktreeOf(work);
    await server.start();

    await api.retry(work.id);

    const again = await api.work(work.id);
    expect(again).toMatchObject({ state: 'working', failure: null });
    expect(await project.gitIn(again, 'branch', '--show-current')).toBe(work.branch);
    expect(await project.gitIn(again, 'log', '-1', '--format=%s')).toBe('Pin the limit');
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
