import type { KnownRepository } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// There is one board, and it is yours. One server runs on this machine, whichever directory it was
// started in, and every directory opens the same one: all your agents are there. Each piece of work
// is in one repository, and says which. What fills the machine or your Claude plan is shared by all
// of them: the places for agents, the turns of heavy commands, the limits of the plan.
//
// Here `switchyard` is the repository T-Flow was started in, and `ledger` is another.

const NOT_TRUSTED_LINE =
  'This repository is not trusted yet: the app asks you before any agent runs in it.';

const ids = (repositories: KnownRepository[]) => repositories.map(({ id }) => id);

test.describe('T-Flow opened from another repository while it runs', () => {
  test('is the one that runs: no second server starts, and its address opens the same board', async ({
    project,
    server,
    api,
  }) => {
    const ledger = new TFlowCli(await project.another('ledger'));

    const start = await ledger.start('--no-open');

    expect(start.serves).toBe(false);
    expect(start.exitCode).toBe(0);
    expect(start.stdout.trim().split('\n')).toEqual([
      NOT_TRUSTED_LINE,
      `T-Flow is already running at ${server.url}`,
      `Open it at ${server.url}/?key=${server.key}&in=ledger`,
    ]);
    expect(ids(await api.repositories())).toEqual(['switchyard', 'ledger']);
  });

  test('has the work of both on the board, each saying which repository it is in', async ({
    api,
    works,
    ledger,
  }) => {
    await works.add('Rate-limit the events API per API key');
    await ledger.works.add('Round half to even in the trial balance');

    const board = (await api.listWork()).map((work) => [work.title, work.repository]);

    expect(board).toEqual([
      ['Rate-limit the events API per API key', 'switchyard'],
      ['Round half to even in the trial balance', 'ledger'],
    ]);
    expect(await ledger.api.listWork()).toEqual(await api.listWork());
  });

  test('opens in the browser there, by a pass, as a first start does', async ({
    project,
    server,
  }) => {
    const ledger = new TFlowCli(await project.another('ledger'));

    await ledger.start();

    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();
    expect(opened).toMatch(/^http:\/\/localhost:\d+\/\?pass=[\w-]{43}&in=ledger$/);
    expect(new URL(opened).origin).toBe(server.url);
    expect(opened).not.toContain(server.key);
  });

  test('tells the app that is open: the repository is there without a reload', async ({
    project,
    api,
  }) => {
    const events = await api.events();

    await new TFlowCli(await project.another('ledger')).start('--no-open');

    const announced = await events.next((event) => event.type === 'repositories');
    events.close();
    expect(announced.data).toMatchObject({
      repositories: [
        { id: 'switchyard', standing: 'ready' },
        { id: 'ledger', standing: 'not-trusted' },
      ],
    });
  });

  test('leaves the board as it is when T-Flow refuses that repository', async ({
    project,
    server,
    api,
    works,
  }) => {
    const work = await works.add();
    const ledger = await project.another('ledger');
    await ledger.link('.t-flow/worktrees', project.outside('theirs'));

    const start = await new TFlowCli(ledger).start('--no-open');

    expect(start.serves).toBe(false);
    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/worktrees is a symbolic link');
    expect(ids(await api.repositories())).toEqual(['switchyard']);
    expect((await api.work(work.id)).state).toBe('working');
    expect(server.running).toBe(true);
  });
});

test.describe('two starts at the same moment, in two repositories', () => {
  test('make one server: the other start points at it', async ({ project, idleServer, others }) => {
    const ledger = await project.another('ledger');

    const starts = await Promise.allSettled([idleServer.start(), others.startIn(ledger)]);

    const refused = starts.filter((start) => start.status === 'rejected');
    expect(refused).toHaveLength(1);
    expect(String(refused[0]?.reason)).toContain('T-Flow is already running at');
  });
});

test.describe('T-Flow started where there is no repository', () => {
  test('has all your work, and takes up the agents of every repository', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await ledger.works.add('Round half to even in the trial balance');
    await server.stop();

    const {
      api,
      agents,
      server: started,
    } = await others.startIn(await project.folderOfNoRepository());

    expect((await api.listWork()).map(({ id, state, resumed }) => [id, state, resumed])).toEqual([
      [first.id, 'working', true],
      [second.id, 'working', true],
    ]);
    await agents.of(second).says('Going on.');
    expect(started.urlWithKey).toBe(`${started.url}/?key=${started.key}`);
    expect(started.output).not.toContain(NOT_TRUSTED_LINE);
  });

  test('names no repository as the one you are in, and still counts all of them', async ({
    project,
    server,
    works,
    ledger,
    others,
  }) => {
    await works.addAt('Approve the plan');
    await ledger.works.add('Round half to even in the trial balance');
    await server.stop();

    const { api } = await others.startIn(await project.folderOfNoRepository());

    expect(await api.project()).toMatchObject({
      repository: null,
      directory: null,
      trust: null,
      agents: { limit: 4, running: 1, queued: 0 },
      needsYou: 1,
    });
  });

  test('takes no work before T-Flow was ever opened in a repository, and says how', async ({
    project,
    others,
  }) => {
    const { api } = await others.startIn(await project.folderOfNoRepository());

    expect(await api.repositories()).toEqual([]);
    await expect(api.addWork({ description: 'Write a greeting' })).rejects.toMatchObject({
      status: 400,
      code: 'repository_needed',
      message: expect.stringContaining('Run t-flow start in a git repository'),
    });
  });
});

test.describe('new work', () => {
  test('goes to the repository it is added to: its branch and its worktree are made there alone', async ({
    project,
    works,
    ledger,
  }) => {
    const before = await project.branches();

    const work = await ledger.works.add('Round half to even in the trial balance');

    expect(work.repository).toBe('ledger');
    expect(await ledger.project.branches()).toContain(work.branch);
    expect(await ledger.project.worktrees()).toEqual([work.worktree]);
    expect(await ledger.project.gitIn(work, 'show', 'HEAD:README.md')).toContain('# ledger');
    expect(await project.branches()).toEqual(before);
    expect(await works.file(work, 'README.md')).toContain('# ledger');
  });

  test('has to say which repository, once there are several', async ({ api, ledger }) => {
    await expect(api.addWork({ description: 'Write a greeting' })).rejects.toMatchObject({
      status: 400,
      code: 'repository_needed',
      message: expect.stringContaining('switchyard, ledger'),
    });
    await expect(
      api.in('nowhere').addWork({ description: 'Write a greeting' }),
    ).rejects.toMatchObject({ status: 404, code: 'unknown_repository' });

    expect(await ledger.api.listWork()).toEqual([]);
  });

  test('need not say so while there is one: that one it is', async ({ api }) => {
    expect((await api.addWork({ description: 'Write a greeting' })).repository).toBe('switchyard');
  });

  test.describe('from an issue', () => {
    test.use({ defaultFlowTakes: 'issue' });

    test('is read from the GitHub of its own repository', async ({ api, ledger }) => {
      const work = await ledger.api.addWork({ issue: 451 });

      expect(work.source).toMatchObject({ kind: 'issue', repository: 'quietloop/ledger' });
      expect((await api.in('switchyard').issue(451)).repository).toBe('quietloop/switchyard');
    });
  });
});

test.describe('what the agents of all repositories share', () => {
  test.use({ agentLimit: 1, heavy: { limit: 1, commands: ['check all'] } });

  test('the places to run in: work of one waits behind that of another, oldest first', async ({
    api,
    works,
    agents,
    ledger,
  }) => {
    const running = await works.add('Rate-limit the events API per API key');
    const next = await ledger.works.add('Round half to even in the trial balance');
    const last = await works.add('Bump Node to 22');
    expect([running, next, last].map((work) => [work.repository, work.queuePosition])).toEqual([
      ['switchyard', null],
      ['ledger', 1],
      ['switchyard', 2],
    ]);

    await agents.of(running).handsOver({ title: 'Plan written' });

    expect((await api.work(next.id)).state).toBe('working');
    expect((await api.work(last.id)).state).toBe('queued');
  });

  test('the turns of heavy commands', async ({ api, works, agents, checks, ledger }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await ledger.works.add('Round half to even in the trial balance');
    expect([first.repository, second.repository]).toEqual(['switchyard', 'ledger']);
    await api.startNow(second.id);
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check all types');

    await expect
      .poll(async () => (await api.project()).heavy)
      .toEqual({ limit: 1, running: 1, waiting: 1 });
    checks.end('unit');
    await expect.poll(() => checks.running()).toEqual(['types']);
  });

  test('a limit of your Claude plan: once one agent reaches it, none is started anywhere', async ({
    api,
    works,
    agents,
    ledger,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const resetsAt = new Date(Date.now() + 3 * 3_600_000).toISOString();
    await agents.of(work).reachesLimit({ which: '5-hour', resetsAt });

    const other = await ledger.works.add('Round half to even in the trial balance');

    expect(await api.work(other.id)).toMatchObject({
      repository: 'ledger',
      state: 'queued',
      live: 'Starts when your 5-hour Claude limit resets.',
    });
  });
});

test.describe('the project, asked about from each repository', () => {
  test('is that repository, and counts the agents and the gates of all', async ({
    api,
    project,
    works,
    ledger,
  }) => {
    await works.addAt('Approve the plan');
    await ledger.works.add('Round half to even in the trial balance');

    const everywhere = { agents: { limit: 4, running: 1, queued: 0 }, needsYou: 1 };
    expect(await api.in('switchyard').project()).toMatchObject({
      repository: 'quietloop/switchyard',
      directory: project.directory,
      ...everywhere,
    });
    expect(await ledger.api.project()).toMatchObject({
      repository: 'quietloop/ledger',
      directory: ledger.project.directory,
      ...everywhere,
    });
  });
});

test.describe('the checks at start-up', () => {
  test('of git are of each repository, and tell of the one that cannot have worktrees yet', async ({
    project,
    api,
  }) => {
    const empty = await project.another('empty');
    await empty.git('checkout', '--quiet', '--orphan', 'nothing-committed');

    await new TFlowCli(empty).start('--no-open');

    const gitIn = async (id: string) =>
      (await api.in(id).project()).checks.find((check) => check.id === 'git');
    expect(await gitIn('switchyard')).toMatchObject({ ok: true, text: 'git worktrees ready' });
    expect(await gitIn('empty')).toMatchObject({
      ok: false,
      text: 'git worktrees need a first commit in this repository',
    });
  });

  test('are those of the machine alone where there is no repository', async ({
    project,
    others,
  }) => {
    const { api } = await others.startIn(await project.folderOfNoRepository());

    expect((await api.project()).checks.map(({ id }) => id)).toEqual(['agent', 'github', 'limit']);
  });
});

test.describe('the repositories T-Flow knows', () => {
  test('are told with their name, their place, and whether agents may run there', async ({
    api,
    project,
    ledger,
  }) => {
    expect(await api.repositories()).toEqual([
      {
        id: 'switchyard',
        name: 'quietloop/switchyard',
        directory: project.directory,
        standing: 'ready',
      },
      {
        id: 'ledger',
        name: 'quietloop/ledger',
        directory: ledger.project.directory,
        standing: 'ready',
      },
    ]);
  });

  test('are told apart when their folders have the same name', async ({ project, api }) => {
    const mine = await project.another('forks/switchyard');

    await new TFlowCli(mine).start('--no-open');

    expect((await api.repositories()).map(({ id, directory }) => [id, directory])).toEqual([
      ['switchyard', project.directory],
      ['switchyard-2', mine.directory],
    ]);
  });

  test('are two when one remote was cloned twice, each with its own work', async ({
    project,
    api,
    works,
  }) => {
    await project.push();
    const again = await project.cloneFromRemote('switchyard-for-reviews');
    await new TFlowCli(again).start('--no-open');
    await api.in(again.id).trust();
    await works.add();

    const work = await api.in(again.id).addWork({ description: 'Review the retry queue' });

    expect(work.repository).toBe('switchyard-for-reviews');
    expect((await api.listWork()).map(({ repository }) => repository)).toEqual([
      'switchyard',
      'switchyard-for-reviews',
    ]);
    expect(await project.branches()).not.toContain(work.branch);
  });
});

test.describe('the next start, in whichever repository it is typed', () => {
  test('takes up the agents of all of them, and says so of all', async ({
    server,
    works,
    ledger,
    others,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await ledger.works.addAt('Approve the plan');
    await server.stop();

    const { api } = await others.startIn(ledger.project);

    expect(await api.work(first.id)).toMatchObject({
      state: 'working',
      resumed: true,
      repository: 'switchyard',
    });
    expect(await api.work(second.id)).toMatchObject({ state: 'waiting', repository: 'ledger' });
    expect((await api.in('ledger').project()).restored).toEqual({
      resumed: 1,
      waitingOnYou: 0,
      gatesOpen: 1,
    });
  });
});
