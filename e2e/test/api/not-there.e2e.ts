import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// A repository's folder may be deleted, or moved, or on a disk that is not plugged in. Its work is
// yours all the same: it stays on the board, to be read, with its sessions and its files. Nothing
// can be done with it, since there is nowhere to do it. The rest of the board does not notice.
//
// Here `switchyard` goes away, and `ledger` is the repository that stays.

const NOT_THERE = { status: 409, code: 'repository_not_there' };

test.describe('the work of a repository that is not there', () => {
  test('is still on the board, whole: its session, its history, its handoffs and its files', async ({
    project,
    server,
    api: before,
    works,
    agents,
    samples,
    ledger,
    others,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).says('Implementing against the approved tests.');
    const attached = await before.attach(work.id, samples.log);
    const [{ entries }, history, handoffs] = await Promise.all([
      before.session(work.id),
      before.history(work.id),
      before.handoffs(work.id),
    ]);
    await server.stop();
    await project.deleteLocalCopy();

    const { api } = await others.startIn(ledger.project);

    expect(await api.work(work.id)).toMatchObject({ title: work.title, repository: 'switchyard' });
    expect((await api.session(work.id)).entries.slice(0, entries.length)).toEqual(entries);
    expect(await api.history(work.id)).toEqual(history);
    expect(await api.handoffs(work.id)).toEqual(handoffs);
    const { bytes } = await api.download(attached);
    expect(bytes.equals(await samples.bytes(samples.log))).toBe(true);
  });

  test('is told apart by its repository, which says that it is not there, and where it was', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    await works.add();
    await server.stop();
    await project.deleteLocalCopy();

    const { api } = await others.startIn(ledger.project);

    expect(
      (await api.repositories()).map(({ id, directory, standing }) => [id, directory, standing]),
    ).toEqual([
      ['switchyard', project.directory, 'not-there'],
      ['ledger', ledger.project.directory, 'ready'],
    ]);
  });

  test('is not taken up, and nothing on it can be changed, whatever is asked', async ({
    project,
    server,
    works,
    ledger,
    others,
    samples,
  }) => {
    const working = await works.add('Rate-limit the events API per API key');
    const atGate = await works.addAt('Approve the plan');
    await server.stop();
    await project.deleteLocalCopy();
    const { api, agents } = await others.startIn(ledger.project);
    const left = await api.listWork();

    const asked = [
      () => api.approve(atGate.id),
      () => api.requestChanges(atGate.id, 'Smaller.'),
      () => api.say(working.id, 'Go on.'),
      () => api.pause(working.id),
      () => api.interrupt(working.id),
      () => api.attach(working.id, samples.log),
      () => api.in('switchyard').addWork({ description: 'Write a greeting' }),
    ];

    for (const ask of asked) await expect(ask()).rejects.toMatchObject(NOT_THERE);
    await expect(api.approve(atGate.id)).rejects.toThrow(project.directory);
    expect(left.filter((work) => work.resumed)).toEqual([]);
    expect(await api.listWork()).toEqual(left);
    expect(await agents.of(working).told()).toHaveLength(1);
  });

  test('can still be taken off the board', async ({
    project,
    server,
    works,
    ledger,
    others,
    api: before,
    samples,
  }) => {
    const work = await works.add();
    const attached = await before.attach(work.id, samples.log);
    await server.stop();
    await project.deleteLocalCopy();
    const { api } = await others.startIn(ledger.project);

    await api.removeWork(work.id);

    expect(await api.listWork()).toEqual([]);
    expect(await project.home.exists(`files/${attached.id}`)).toBe(false);
  });
});

test.describe('the rest of the board, while a repository is not there', () => {
  test.use({ agentLimit: 1 });

  test('goes on: what is not there holds no place among the agents, and waits on nobody', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    const gone = await works.add('Rate-limit the events API per API key');
    const queued = await ledger.works.add('Round half to even in the trial balance');
    await server.stop();
    await project.deleteLocalCopy();

    const { api, agents } = await others.startIn(ledger.project);

    expect((await api.work(queued.id)).state).toBe('working');
    await agents.of(queued).says('Reading the rounding rules.');
    expect(await api.project()).toMatchObject({
      agents: { limit: 1, running: 1, queued: 0 },
      needsYou: 0,
    });
    expect((await api.work(gone.id)).needsYou).toBe(false);
  });

  test('counts no gate of it among what needs you', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    const gate = await works.addAt('Approve the plan');
    await server.stop();
    await project.deleteLocalCopy();

    const { api } = await others.startIn(ledger.project);

    expect(await api.work(gate.id)).toMatchObject({ state: 'waiting', needsYou: false });
    expect((await api.project()).needsYou).toBe(0);
  });
});

test.describe('a repository that is deleted while T-Flow runs, even the one it was started in', () => {
  test('takes nothing else down: the server stays, and the others go on', async ({
    project,
    server,
    api,
    works,
    agents,
    ledger,
  }) => {
    const gate = await works.addAt('Approve the plan');
    const other = await ledger.works.addAt('Approve the plan');

    await project.deleteLocalCopy();

    await expect(api.approve(gate.id)).rejects.toMatchObject(NOT_THERE);
    expect(await api.approve(other.id)).toMatchObject({ state: 'working' });
    await agents.of(other).says('Tests first.');
    const next = await ledger.works.add('Drop the unused currency table');
    expect(await works.file(next, 'README.md')).toContain('# ledger');
    expect((await api.work(gate.id)).step).toBe('Approve the plan');
    expect(server.running).toBe(true);
  });
});

test.describe('a repository that is there again, as when its disk is plugged back in', () => {
  test('is taken up by the next t-flow start, wherever it is typed, and is still trusted', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    const work = await works.add();
    await server.stop();
    const away = await project.moveTo('unplugged');
    const { api } = await others.startIn(ledger.project);
    expect((await api.work(work.id)).resumed).toBe(false);
    expect((await api.repositories())[0]).toMatchObject({
      id: 'switchyard',
      standing: 'not-there',
    });

    await away.moveTo('switchyard');
    await new TFlowCli(ledger.project).start('--no-open');

    expect((await api.repositories())[0]).toMatchObject({ id: 'switchyard', standing: 'ready' });
    expect(await api.work(work.id)).toMatchObject({ state: 'working', resumed: true });
  });
});
