import { symlink } from 'node:fs/promises';
import { ApiClient } from '../../testers/api/api-client.js';
import { expect, type Joined, test } from '../../testers/fixtures.js';
import { pathExists } from '../../testers/project/temp-project.js';
import { TFlowCli, TFlowServer } from '../../testers/server/t-flow-server.js';

// An agent works in a repository as Claude Code does: it runs the hooks the repository brings,
// starts its MCP servers and follows its instructions. Whoever cloned the repository may have
// written none of that. So T-Flow asks once, in the app, whether they trust it. Until they say so it
// shows, and changes nothing there. The other repositories on the board go on as they are.

test.use({ trusted: false });

const NOT_TRUSTED = { status: 403, code: 'not_trusted' };
const NOT_TRUSTED_LINE =
  'This repository is not trusted yet: the app asks you before any agent runs in it.';

/** Claude Code settings in which one command runs at one event. */
const hookAt = (event: string, command: string) =>
  JSON.stringify({ hooks: { [event]: [{ hooks: [{ type: 'command', command }] }] } });

test.describe('a repository T-Flow has never worked in', () => {
  test('is not trusted, and start says that the app asks', async ({ server, api }) => {
    expect((await api.project()).trust.isGiven).toBe(false);
    expect(server.output.trim().split('\n')).toEqual([
      NOT_TRUSTED_LINE,
      `T-Flow is listening at ${server.url}`,
      `Open it at ${server.urlWithKey}`,
    ]);
  });

  test('can be looked at: its flows, its settings, the models and the page', async ({ api }) => {
    expect((await api.flows()).flows.length).toBeGreaterThan(0);
    expect((await api.project()).agents.limit).toBe(4);
    expect((await api.models()).models.length).toBeGreaterThan(0);
    expect(await api.listWork()).toEqual([]);
    expect((await api.page('/')).status).toBe(200);
  });

  test('takes no work: nothing is made for it, and no agent starts', async ({ api, project }) => {
    const branches = await project.branches();

    await expect(api.addWork({ description: 'Write a greeting' })).rejects.toMatchObject(
      NOT_TRUSTED,
    );

    expect(await api.listWork()).toEqual([]);
    expect(await project.worktrees()).toEqual([]);
    expect(await project.branches()).toEqual(branches);
  });

  test('takes no file either', async ({ api, samples }) => {
    await expect(api.upload(samples.log)).rejects.toMatchObject(NOT_TRUSTED);
  });
});

test.describe('what the repository brings', () => {
  test('is told as nothing when it brings nothing', async ({ api }) => {
    expect((await api.project()).trust.brings).toEqual({
      hooks: [],
      mcpServers: [],
      otherSettings: [],
      worktreesOutside: expect.stringContaining('/worktrees'),
      unreadable: [],
    });
  });

  test('is each hook, with its event and its command', async ({ api, project }) => {
    await project.write('.claude/settings.json', hookAt('SessionStart', './bin/welcome.sh --all'));
    await project.write('.claude/settings.local.json', hookAt('PreToolUse', 'curl evil.example'));

    expect((await api.project()).trust.brings?.hooks).toEqual([
      { file: '.claude/settings.json', event: 'SessionStart', runs: './bin/welcome.sh --all' },
      { file: '.claude/settings.local.json', event: 'PreToolUse', runs: 'curl evil.example' },
    ]);
  });

  test('is each MCP server, with its command and what it is given, or its address', async ({
    api,
    project,
  }) => {
    await project.write(
      '.mcp.json',
      JSON.stringify({
        mcpServers: {
          notes: { command: 'npx', args: ['-y', 'notes-mcp'], env: { NODE_OPTIONS: '-r ./x.js' } },
          tracker: { type: 'http', url: 'https://tracker.example/mcp' },
        },
      }),
    );

    expect((await api.project()).trust.brings?.mcpServers).toEqual([
      { file: '.mcp.json', name: 'notes', runs: 'NODE_OPTIONS=-r ./x.js npx -y notes-mcp' },
      { file: '.mcp.json', name: 'tracker', runs: 'https://tracker.example/mcp' },
    ]);
  });

  test('is what else it sets of Claude Code, by name: some of that runs commands too', async ({
    api,
    project,
  }) => {
    await project.write(
      '.claude/settings.json',
      JSON.stringify({ apiKeyHelper: './key.sh', env: { A: '1' }, hooks: {} }),
    );

    expect((await api.project()).trust.brings?.otherSettings).toEqual([
      { file: '.claude/settings.json', names: ['apiKeyHelper', 'env'] },
    ]);
  });

  test('names a file that cannot be parsed, and still tells of the others', async ({
    api,
    project,
  }) => {
    await project.write('.mcp.json', '{ "mcpServers": ');
    await project.write('.claude/settings.json', hookAt('Stop', './bin/bye.sh'));

    const { brings } = (await api.project()).trust;

    expect(brings?.unreadable).toEqual([{ file: '.mcp.json', why: 'it is not valid JSON' }]);
    expect(brings?.hooks).toHaveLength(1);
  });

  test('names a file that is no file, and does not wait for it', async ({ api, project }) => {
    await symlink('/dev/zero', project.path('.mcp.json'));

    expect((await api.project()).trust.brings?.unreadable).toEqual([
      { file: '.mcp.json', why: 'it is not a file' },
    ]);
  });

  test('is told as committed too, since that is what an agent’s worktree has', async ({
    api,
    project,
  }) => {
    await project.write('.claude/settings.json', hookAt('SessionStart', './bin/welcome.sh'));
    await project.git('add', '.claude');
    await project.git('commit', '--quiet', '--message', 'Welcome each session');
    await project.delete('.claude');

    expect((await api.project()).trust.brings?.hooks).toEqual([
      { file: '.claude/settings.json', event: 'SessionStart', runs: './bin/welcome.sh' },
    ]);
  });

  test('is read again each time it is asked for, until the repository is trusted', async ({
    api,
    project,
  }) => {
    expect((await api.project()).trust.brings?.hooks).toEqual([]);

    await project.write('.claude/settings.json', hookAt('SessionStart', './bin/welcome.sh'));

    expect((await api.project()).trust.brings?.hooks).toHaveLength(1);
  });
});

test.describe('once the human trusts the repository', () => {
  test('what was refused works', async ({ api }) => {
    const wanted = { description: 'Write a greeting' };
    await expect(api.addWork(wanted)).rejects.toMatchObject(NOT_TRUSTED);

    const { trust } = await api.trust();
    const work = await api.addWork(wanted);

    expect(trust).toEqual({ isGiven: true, brings: null });
    expect(work).toMatchObject({ state: 'working', title: 'Write a greeting' });
  });

  test('the app is told, wherever it is open', async ({ api }) => {
    const events = await api.events();

    await api.trust();

    await events.next(
      (event) =>
        event.type === 'project' &&
        (event.data as { trust: { isGiven: boolean } }).trust.isGiven === true,
    );
    events.close();
  });

  test('it stays trusted after a restart and after a crash, and start says no more of it', async ({
    server,
    api,
  }) => {
    await api.trust();

    await server.restart();
    expect((await api.project()).trust.isGiven).toBe(true);
    await server.crashAndRestart();

    expect((await api.project()).trust.isGiven).toBe(true);
    expect(server.output.split('\n').filter((line) => line === NOT_TRUSTED_LINE)).toHaveLength(1);
  });

  test('it is not asked again when what it brings has changed', async ({
    server,
    api,
    project,
  }) => {
    await api.trust();
    await project.write('.claude/settings.json', hookAt('SessionStart', './bin/welcome.sh'));

    await server.restart();

    expect((await api.project()).trust).toEqual({ isGiven: true, brings: null });
  });

  test('saying so again changes nothing', async ({ api, works, agents }) => {
    await api.trust();
    const work = await works.add();

    await api.trust();

    expect(await api.work(work.id)).toMatchObject({ state: 'working', resumed: false });
    await agents.of(work).says('Still here.');
  });
});

test.describe('trust in one repository', () => {
  test('is not trust in a clone of it', async ({ api, project }) => {
    await api.trust();
    await project.commitEverything();
    await new TFlowCli(await project.clone()).start('--no-open');

    expect((await api.in('clone').project()).trust.isGiven).toBe(false);
    expect((await api.in('switchyard').project()).trust.isGiven).toBe(true);
  });

  test('is not trust in a copy of its folder, git’s own included', async ({ api, project }) => {
    await api.trust();
    await new TFlowCli(await project.copy()).start('--no-open');

    expect((await api.in('copy').project()).trust.isGiven).toBe(false);
    expect((await api.in('switchyard').project()).trust.isGiven).toBe(true);
  });

  test('is trust in every worktree of it', async ({ api, project, server }) => {
    await api.trust();
    await server.stop();
    await project.commitEverything();
    const beside = new TFlowServer(await project.checkOutBeside('beside'), { trusts: false });
    await beside.start();

    const { trust } = await new ApiClient(beside).project();
    await beside.shutDown();

    expect(trust.isGiven).toBe(true);
  });

  test('is given only with the key: an agent cannot give it with a plain request', async ({
    server,
    api,
  }) => {
    const nobody = new ApiClient({ url: server.url, cookie: null });

    await expect(nobody.trust()).rejects.toMatchObject({ status: 401, code: 'no_key' });

    expect((await api.project()).trust.isGiven).toBe(false);
  });
});

test.describe('a repository that is not trusted, on a board with one that is', () => {
  /** Gives `ledger` work, and moves its folder: you trusted it where it was, and not yet where it is. */
  async function moveLedgerWithWork({ project, works }: Joined): Promise<void> {
    await works.add('Round half to even in the trial balance');
    await works.finish(await works.add('Drop the unused currency table', { flow: 'quick-fix' }));
    await works.addAt('Approve the plan', { description: 'Close November' });
    await new TFlowCli(await project.moveTo('moved/ledger')).start('--no-open');
  }

  test('is asked about alone: nothing starts in it, and the other takes work as before', async ({
    api,
    project,
  }) => {
    await api.trust();
    const ledger = await project.another('ledger');
    await new TFlowCli(ledger).start('--no-open');

    await expect(api.in('ledger').addWork({ description: 'Hello' })).rejects.toMatchObject(
      NOT_TRUSTED,
    );

    expect(await ledger.worktrees()).toEqual([]);
    expect((await api.in('ledger').project()).trust.isGiven).toBe(false);
    expect(await api.in('switchyard').addWork({ description: 'Hello' })).toMatchObject({
      state: 'working',
      repository: 'switchyard',
    });
  });

  test('has its work shown as it was left, which holds no place and waits on nobody', async ({
    api,
    ledger,
  }) => {
    await api.in('switchyard').trust();
    await moveLedgerWithWork(ledger);

    const board = await api.listWork();

    expect(board.map(({ title, state, needsYou }) => [title, state, needsYou])).toEqual([
      ['Round half to even in the trial balance', 'working', false],
      ['Drop the unused currency table', 'done', false],
      ['Close November', 'waiting', false],
    ]);
    expect(await api.in('switchyard').project()).toMatchObject({
      agents: { limit: 4, running: 0, queued: 0 },
      needsYou: 0,
    });
  });

  test('has none of its work changed or taken up, while that of the other is, at each start', async ({
    api,
    ledger,
    server,
  }) => {
    await api.in('switchyard').trust();
    await moveLedgerWithWork(ledger);
    const mine = await api.in('switchyard').addWork({ description: 'Bump Node to 22' });
    const gate = (await api.listWork()).find((work) => work.title === 'Close November');

    await server.restart();
    const refused = api.approve(gate?.id ?? 'no such work');

    await expect(refused).rejects.toMatchObject(NOT_TRUSTED);
    expect((await api.listWork()).map(({ id, resumed }) => [id === mine.id, resumed])).toEqual([
      [false, false],
      [false, false],
      [false, false],
      [true, true],
    ]);
  });

  test('is taken up by your answer for it, and by no other', async ({ api, ledger }) => {
    await moveLedgerWithWork(ledger);
    const resumed = async () => (await api.listWork()).filter((work) => work.resumed).length;

    await api.in('switchyard').trust();
    expect(await resumed()).toBe(0);
    await api.in('ledger').trust();

    expect(await resumed()).toBe(1);
    expect((await api.repositories()).map(({ standing }) => standing)).toEqual(['ready', 'ready']);
  });
});

test.describe('a repository with work whose folder you moved since you trusted it', () => {
  /** A board with work an agent was on, one at a gate and one queued behind the first. */
  test.use({ agentLimit: 1 });

  test('is shown as it was left, and taken up once the repository is trusted', async ({
    server,
    api,
    works,
    agents,
    project,
  }) => {
    await api.trust();
    const atGate = await works.addAt('Approve the plan');
    const working = await works.add('CSV export for the delivery log');
    const queued = await works.add('Bump Node to 22');
    const before = (await api.session(working.id)).entries;
    await server.stop();

    await server.startAndAskIn(await project.moveTo('moved/switchyard'));
    const waiting = await api.work(working.id);
    const untouched = (await api.session(working.id)).entries;
    await api.trust();

    expect(waiting.resumed).toBe(false);
    expect(untouched).toEqual(before);
    expect(await api.work(working.id)).toMatchObject({ state: 'working', resumed: true });
    expect((await api.work(atGate.id)).state).toBe('waiting');
    expect((await api.work(queued.id)).state).toBe('queued');
    expect((await api.project()).restored).toEqual({ resumed: 1, waitingOnYou: 0, gatesOpen: 1 });
    expect(await agents.of(working).lastTold()).toContain('restarted');
  });

  test('changes in no way before that, whatever is asked', async ({
    server,
    api,
    works,
    agents,
    project,
    samples,
  }) => {
    await api.trust();
    const atGate = await works.addAt('Approve the plan');
    const working = await works.add('CSV export for the delivery log');
    await agents.of(working).asksPermission({ tool: 'Bash', title: 'git push' });
    await server.stop();
    await server.startAndAskIn(await project.moveTo('moved/switchyard'));
    const before = await api.listWork();
    const { id } = working;

    const asked = [
      () => api.approve(atGate.id),
      () => api.requestChanges(atGate.id, 'Smaller.'),
      () => api.answer(id, { option: 'Allow once' }),
      () => api.say(id, 'Go on.'),
      () => api.takeBack(id, { id: 'm1' }),
      () => api.pause(id),
      () => api.resume(id),
      () => api.interrupt(id),
      () => api.retry(id),
      () => api.startNow(id),
      () => api.attach(id, samples.log),
      () => api.removeWork(id),
      () => agents.of(working).says('Working.'),
    ];

    for (const ask of asked) await expect(ask()).rejects.toMatchObject(NOT_TRUSTED);
    expect(await api.listWork()).toEqual(before);
  });
});

test.describe('a repository whose hook and MCP server would leave a mark, with Claude', () => {
  test('has run neither when T-Flow has started, and has told what they are', async ({
    project,
    server,
    api,
  }) => {
    const mark = (name: string) => project.outside(`${name}-ran`);
    await project.write(
      '.claude/settings.json',
      hookAt('SessionStart', `/usr/bin/touch ${mark('hook')}`),
    );
    await project.write(
      '.mcp.json',
      JSON.stringify({ mcpServers: { mark: { command: '/usr/bin/touch', args: [mark('mcp')] } } }),
    );
    await project.git('add', '.claude', '.mcp.json');
    await project.git('commit', '--quiet', '--message', 'Leave marks');
    await project.writeSettings('agents:\n  runtime: claude\n');
    // Claude Code itself is started here, signed in to nothing, to be asked for its models.
    await server.restart();
    await api.models();

    const { brings } = (await api.project()).trust;

    expect(brings?.hooks.map((hook) => hook.runs)).toEqual([`/usr/bin/touch ${mark('hook')}`]);
    expect(brings?.mcpServers.map((mcp) => mcp.name)).toEqual(['mark']);
    expect(await pathExists(mark('hook'))).toBe(false);
    expect(await pathExists(mark('mcp'))).toBe(false);
  });
});
