import { rm } from 'node:fs/promises';
import type { Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { pathExists, type TempProject } from '../../testers/project/temp-project.js';
import type { OtherServers, RunningServer } from '../../testers/server/other-servers.js';
import { TFlowCli, type TFlowServer } from '../../testers/server/t-flow-server.js';

// You delete your copy of a repository, and clone it again. Your work in it is still on the board,
// and can go on in the new copy. But a new copy is a stranger until you say otherwise: whoever made
// it can name any remote they like. So T-Flow says which of your repositories it may be, and only
// your answer makes it that one. What was in the old copy alone is gone, and T-Flow says so of each
// piece of work, and starts nothing over by itself.

test.use({ usualWorktrees: true });

/** The new copy T-Flow was opened in, by the name it has before anybody said which one it is. */
const here = ({ server, api }: RunningServer) => api.in(server.openedIn ?? 'none');

/** Deletes the copy T-Flow runs in, clones the repository again, and starts T-Flow there. */
async function comeBack(
  { project, server, others }: { project: TempProject; server: TFlowServer; others: OtherServers },
  folder = 'switchyard',
): Promise<{ clone: TempProject; running: RunningServer }> {
  await server.stop();
  await project.deleteLocalCopy();
  const clone = await project.cloneFromRemote(folder);
  return { clone, running: await others.startIn(clone) };
}

test.describe('a repository that was deleted and cloned again', () => {
  for (const { place, folder } of [
    { place: 'at the same place', folder: 'switchyard' },
    { place: 'somewhere else', folder: 'work/switchyard' },
  ]) {
    test(`${place}: is not trusted, and T-Flow says which of yours it may be`, async ({
      project,
      server,
      works,
      others,
    }) => {
      const work = await works.add();
      await project.push();

      const { running } = await comeBack({ project, server, others }, folder);

      expect((await here(running).project()).trust).toMatchObject({
        isGiven: false,
        knownAs: {
          id: 'switchyard',
          name: 'quietloop/switchyard',
          directory: project.directory,
          unfinished: 1,
        },
      });
      expect(await running.api.work(work.id)).toMatchObject({ state: 'working', resumed: false });
      await expect(here(running).addWork({ description: 'Hello' })).rejects.toMatchObject({
        code: 'not_trusted',
      });
    });

    test(`${place}: is the one it was once you say so, with all of its work`, async ({
      project,
      server,
      api: before,
      works,
      samples,
      others,
    }) => {
      const done = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));
      const attached = await before.attach(done.id, samples.log);
      const { entries } = await before.session(done.id);
      await project.push();
      const { clone, running } = await comeBack({ project, server, others }, folder);

      await here(running).trust('switchyard');

      const { api } = running;
      expect(await api.repositories()).toEqual([
        {
          id: 'switchyard',
          name: 'quietloop/switchyard',
          directory: clone.directory,
          standing: 'ready',
        },
      ]);
      expect(await api.work(done.id)).toMatchObject({ state: 'done', repository: 'switchyard' });
      expect((await api.session(done.id)).entries).toEqual(entries);
      expect((await api.download(attached)).status).toBe(200);
      const next = await api.addWork({ description: 'Write a greeting' });
      expect(await clone.worktrees()).toEqual([next.worktree]);
    });
  }

  test('is another one if you say that instead: the work of the old one stays where it is', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.add();
    await project.push();
    const { running } = await comeBack({ project, server, others });

    await here(running).trust();

    expect((await running.api.repositories()).map(({ id, standing }) => [id, standing])).toEqual([
      ['switchyard', 'not-there'],
      ['switchyard-2', 'ready'],
    ]);
    expect(await running.api.work(work.id)).toMatchObject({
      repository: 'switchyard',
      resumed: false,
    });
  });

  test('is known however the address of its remote is written', async ({
    project,
    server,
    works,
    others,
  }) => {
    await works.add();
    await project.push();
    await server.stop();
    await project.deleteLocalCopy();
    const clone = await project.cloneFromRemote('work/switchyard');
    await clone.git('remote', 'set-url', 'origin', 'https://github.com/quietloop/switchyard');

    const running = await others.startIn(clone);

    expect((await here(running).project()).trust.knownAs?.id).toBe('switchyard');
  });

  test('is known by its place when it never had a remote', async ({
    project,
    server,
    works,
    others,
  }) => {
    await project.git('remote', 'remove', 'origin');
    await server.restart();
    await works.add();
    await project.push();
    await server.stop();
    await project.deleteLocalCopy();
    const clone = await project.cloneFromRemote();
    await clone.git('remote', 'remove', 'origin');

    const running = await others.startIn(clone);

    expect((await here(running).project()).trust.knownAs?.id).toBe('switchyard');
  });
});

test.describe('a stranger’s repository that names the remote of yours', () => {
  test('gets none of its work by that, and does not keep it from the real one', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.add();
    await project.push();
    await server.stop();
    await project.deleteLocalCopy();
    const theirs = await project.another('theirs');
    await theirs.git('remote', 'set-url', 'origin', 'git@github.com:quietloop/switchyard.git');
    const stranger = await others.startIn(theirs);
    const untouched = await stranger.api.work(work.id);
    await stranger.server.stop();

    const real = await others.startIn(await project.cloneFromRemote());

    expect(untouched).toMatchObject({ repository: 'switchyard', resumed: false });
    expect(await theirs.worktrees()).toEqual([]);
    expect((await here(real).project()).trust.knownAs?.id).toBe('switchyard');
    await here(real).trust('switchyard');
    expect((await real.api.work(work.id)).repository).toBe('switchyard');
    expect((await real.api.repositories()).find(({ id }) => id === 'theirs')?.standing).toBe(
      'not-trusted',
    );
  });
});

test.describe('a new repository is not taken for one that it is not', () => {
  test('while the copy you have is still there', async ({ project, server, works, others }) => {
    await works.add();
    await project.push();
    await server.stop();

    const running = await others.startIn(await project.cloneFromRemote('work/switchyard'));

    expect(server.openedIn).toBe('switchyard');
    expect(running.server.openedIn).toBe('switchyard-2');
    expect((await here(running).project()).trust.knownAs).toBeUndefined();
  });

  test('at the place of one you deleted, when its remote is another', async ({
    project,
    server,
    works,
    others,
  }) => {
    await works.add();
    await project.push();
    await server.stop();
    await project.deleteLocalCopy();
    const other = await project.cloneFromRemote();
    await other.git('remote', 'set-url', 'origin', 'git@github.com:somebody/else.git');

    const running = await others.startIn(other);

    expect(running.server.openedIn).toBe('switchyard-2');
    expect((await here(running).project()).trust.knownAs).toBeUndefined();
  });

  test('and the answer cannot name one that T-Flow did not', async ({ project, api, ledger }) => {
    await project.push();
    const again = await project.cloneFromRemote('work/switchyard');
    await new TFlowCli(again).start('--no-open');

    await expect(api.in('switchyard-2').trust('ledger')).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });

    expect((await ledger.api.project()).directory).toBe(ledger.project.directory);
    expect((await api.in('switchyard-2').project()).trust.isGiven).toBe(false);
  });
});

test.describe('unfinished work, once its repository has come back in a new copy', () => {
  /** What the work says when its agent would go on, and the worktree it was in is gone. */
  const goneWith = (work: Work) => `Its worktree is gone: ${work.worktree}`;

  test('that an agent was on, on a branch nobody pushed: says what is gone, and starts nothing over', async ({
    project,
    server,
    works,
    agents: before,
    others,
  }) => {
    await project.push();
    const work = await works.addAt('Implement');
    const told = await before.of(work).told();
    const { clone, running } = await comeBack({ project, server, others });

    await here(running).trust('switchyard');

    const { api, agents } = running;
    const left = await api.work(work.id);
    expect(left).toMatchObject({ state: 'failed', needsYou: true, step: 'Implement' });
    expect(left.failure).toContain(goneWith(work));
    expect(left.failure).toContain(`The branch ${work.branch} is gone too`);
    expect(await agents.of(work).told()).toEqual(told);
    expect(await clone.worktrees()).toEqual([]);
    expect(await clone.branches()).toEqual(['main']);
  });

  test('says the same when you retry it: there is nothing to go on from', async ({
    project,
    server,
    works,
    others,
  }) => {
    await project.push();
    const work = await works.addAt('Implement');
    const { clone, running } = await comeBack({ project, server, others });
    await here(running).trust('switchyard');

    await running.api.retry(work.id);

    await expect.poll(async () => (await running.api.work(work.id)).state).toBe('failed');
    expect((await running.api.work(work.id)).failure).toContain(goneWith(work));
    expect(await clone.branches()).toEqual(['main']);
  });

  test('whose branch was pushed: goes on from it when you retry, and its agent is told', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.addAt('Implement');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await project.push();
    const { clone, running } = await comeBack({ project, server, others });
    await here(running).trust('switchyard');
    const { api, agents } = running;
    expect((await api.work(work.id)).failure).toContain(
      `Retry makes it anew from the branch ${work.branch}, as that was pushed`,
    );

    await api.retry(work.id);

    const again = await api.work(work.id);
    expect(again).toMatchObject({ state: 'working', step: 'Implement', branch: work.branch });
    expect(await clone.worktrees()).toEqual([again.worktree]);
    expect(await clone.gitIn(again, 'log', '-1', '--format=%s')).toBe('Pin the limit');
    expect(await agents.of(work).lastTold()).toContain('worktree was made anew');
  });

  test('at a gate: waits there with what was handed over, and says what is gone once an agent is needed', async ({
    project,
    server,
    works,
    agents: before,
    others,
  }) => {
    await project.push();
    const work = await works.add();
    await before.of(work).handsOver({ title: 'Plan written', summary: 'Hold it to 600.' });
    const { running } = await comeBack({ project, server, others });
    await here(running).trust('switchyard');
    const { api } = running;
    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      needsYou: true,
      handoff: { title: 'Plan written', summary: 'Hold it to 600.' },
    });

    await api.approve(work.id);

    await expect.poll(async () => (await api.work(work.id)).state).toBe('failed');
    expect(await api.work(work.id)).toMatchObject({
      step: 'Write the tests first',
      failure: expect.stringContaining(goneWith(work)),
    });
    expect((await api.handoffs(work.id))[0]?.decision?.kind).toBe('approved');
  });

  test('at a gate: its agent can be asked, in a worktree made from the branch that was pushed', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.addAt('Approve the plan');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await project.push();
    const { clone, running } = await comeBack({ project, server, others });
    await here(running).trust('switchyard');
    const { api, agents } = running;

    await api.say(work.id, 'Why Redis?');

    expect(await agents.of(work).heard()).toEqual(['Why Redis?']);
    const now = await api.work(work.id);
    expect(now).toMatchObject({ state: 'waiting', step: 'Approve the plan' });
    expect(await clone.worktrees()).toEqual([now.worktree]);
    expect(await clone.gitIn(now, 'log', '-1', '--format=%s')).toBe('Pin the limit');
  });

  test('at its last gate: can be marked done, since no agent is needed', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.addAt('Merge');
    await project.push();
    const { running } = await comeBack({ project, server, others });
    await here(running).trust('switchyard');

    expect((await running.api.approve(work.id)).state).toBe('done');
  });

  test.describe('that was queued', () => {
    test.use({ agentLimit: 1 });

    test('and never begun: starts in its turn, on a branch and in a worktree made for it now', async ({
      project,
      server,
      works,
      others,
    }) => {
      await project.push();
      await works.add('Rate-limit the events API per API key');
      const queued = await works.add('CSV export for the delivery log');
      const { clone, running } = await comeBack({ project, server, others });

      await here(running).trust('switchyard');

      await expect.poll(async () => (await running.api.work(queued.id)).state).toBe('working');
      const { branch, worktree } = await running.api.work(queued.id);
      expect(branch).toBe(queued.branch);
      expect(await clone.worktrees()).toEqual([worktree]);
    });
  });

  test.describe('whose worktree was outside of the repository', () => {
    test.use({ usualWorktrees: false });

    test('leaves the files in it as they are: they may be the only copy', async ({
      project,
      server,
      works,
      agents,
      others,
    }) => {
      const work = await works.addAt('Implement');
      await agents.of(work).writes('notes.txt', 'Not committed yet.\n');
      await project.push();
      const { running } = await comeBack({ project, server, others });
      await here(running).trust('switchyard');
      const { api } = running;
      expect((await api.work(work.id)).failure).toContain(
        `Its files are still in ${work.worktree}, but no longer part of a repository`,
      );

      await api.retry(work.id);

      const again = await api.work(work.id);
      expect(again.state).toBe('working');
      expect(again.worktree).not.toBe(work.worktree);
      expect(await pathExists(`${work.worktree}/notes.txt`)).toBe(true);
    });
  });
});

test.describe('a repository whose folder was moved or renamed', () => {
  test('is the same one at another place: its work is with it, and T-Flow asks for trust again', async ({
    project,
    server,
    works,
    others,
  }) => {
    const work = await works.addAt('Approve the plan');
    await server.stop();
    const moved = await project.moveTo('archive/switchyard-2026');

    const { api } = await others.startIn(moved);

    expect(await api.repositories()).toEqual([
      {
        id: 'switchyard',
        name: 'quietloop/switchyard',
        directory: moved.directory,
        standing: 'not-trusted',
      },
    ]);
    expect((await api.project()).trust.knownAs).toBeUndefined();
    await api.trust();
    expect(await api.approve(work.id)).toMatchObject({ repository: 'switchyard' });
  });

  test('has its worktrees with it: agents go on in them, with what was not committed', async ({
    project,
    server,
    works,
    agents: before,
    others,
  }) => {
    const work = await works.addAt('Implement');
    await before.of(work).writes('notes.txt', 'Not committed yet.\n');
    await server.stop();
    const moved = await project.moveTo('archive/switchyard');
    const { api, agents, works: worksNow } = await others.startIn(moved);

    await api.trust();

    const now = await api.work(work.id);
    expect(now).toMatchObject({ state: 'working', resumed: true });
    expect(now.worktree).toBe(work.worktree?.replace(project.directory, moved.directory));
    expect(await worksNow.file(work, 'notes.txt')).toBe('Not committed yet.\n');
    expect(await moved.gitIn(now, 'branch', '--show-current')).toBe(work.branch);
    await agents.of(work).says('Going on.');
  });
});

test.describe('a repository whose folder has the same name in other letters: switchyard, then Switchyard', () => {
  test('is where it was on a disk that takes the two for one: trusted, with its agents at work', async ({
    project,
    server,
    works,
    agents: before,
    others,
  }) => {
    test.skip(!(await pathExists(project.directory.toUpperCase())), 'This disk tells them apart.');
    const work = await works.addAt('Implement');
    await before.of(work).writes('notes.txt', 'Not committed yet.\n');
    await server.stop();
    const renamed = await project.moveTo('Switchyard');

    const { api, agents, works: worksNow } = await others.startIn(renamed);

    expect(await api.repositories()).toEqual([
      {
        id: 'switchyard',
        name: 'quietloop/switchyard',
        directory: renamed.directory,
        standing: 'ready',
      },
    ]);
    const now = await api.work(work.id);
    expect(now).toMatchObject({ state: 'working', resumed: true });
    expect(await renamed.worktrees()).toHaveLength(1);
    expect(await worksNow.file(now, 'notes.txt')).toBe('Not committed yet.\n');
    await agents.of(work).says('Going on.');
  });
});

test.describe('a worktree that was deleted, while its repository stayed', () => {
  test('stops its work with what is gone, and Retry makes it anew from the branch', async ({
    project,
    server,
    api,
    works,
  }) => {
    const work = await works.addAt('Implement');
    await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Pin the limit');
    await server.stop();
    await rm(work.worktree ?? '', { recursive: true });

    await server.start();
    const stopped = await api.work(work.id);
    await api.retry(work.id);

    expect(stopped.state).toBe('failed');
    expect(stopped.failure).toContain(`Its worktree is gone: ${work.worktree}`);
    expect(stopped.failure).toContain(`Retry makes it anew from the branch ${work.branch}`);
    const again = await api.work(work.id);
    expect(again.state).toBe('working');
    expect(await project.gitIn(again, 'log', '-1', '--format=%s')).toBe('Pin the limit');
  });
});
