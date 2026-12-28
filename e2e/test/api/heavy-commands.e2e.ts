import type { ServerEvent, Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// Agents think at little cost to the machine: what fills it are the builds and the test suites
// they run. The settings name those commands and say how many may run at once, over all agents.
// The others wait for their turn, however they were started.
//
// The heavy command here is `check all`. A test holds each one open by its label, and ends it.

test.use({ heavy: { limit: 1, commands: ['check all'] } });

test.describe('a heavy command', () => {
  test('runs at once while there is room', async ({ works, agents, checks }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).shell('check all unit');

    await expect.poll(() => checks.running()).toEqual(['unit']);
  });

  test('waits for its turn while another agent’s runs', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check all types');

    await expect
      .poll(async () => (await api.project()).heavy)
      .toEqual({ limit: 1, running: 1, waiting: 1 });
    expect(checks.started()).toEqual(['unit']);
  });

  test('starts by itself when the one before it ends', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(second).shell('check all types');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);

    checks.end('unit');

    await expect.poll(() => checks.running()).toEqual(['types']);
    expect((await api.project()).heavy).toEqual({ limit: 1, running: 1, waiting: 0 });
  });

  test('takes its turn in the order it was asked for', async ({ api, works, agents, checks }) => {
    const labels = ['one', 'two', 'three'];
    for (const [index, label] of labels.entries()) {
      const work = await works.add(`Work ${label}`);
      await agents.of(work).shell(`check all ${label}`);
      await expect
        .poll(async () => (await api.project()).heavy)
        .toEqual({ limit: 1, running: 1, waiting: index });
    }

    for (const label of labels) {
      await expect.poll(() => checks.running()).toEqual([label]);
      checks.end(label);
    }

    await expect.poll(async () => (await api.project()).heavy?.running).toBe(0);
    expect(checks.started()).toEqual(labels);
  });

  test('gives the agent its output and its exit code, as if it had run directly', async ({
    works,
    agents,
    checks,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).shell('check all unit > said.txt; echo "exit $?" >> said.txt');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    checks.end('unit', 3);

    await expect.poll(() => works.written(work, 'said.txt')).toBe('checked unit\nexit 3\n');
  });

  test('says that it waits, to the agent that reads its output', async ({
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check all types 2> said.txt');

    await expect
      .poll(() => works.written(second, 'said.txt'))
      .toBe('T-Flow: waiting for a turn to run "check all types" (1 of 1 running).\n');
  });
});

test.describe('however an agent starts a heavy command', () => {
  test('left running in the background, it keeps its place until it ends', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('(check all unit > unit.log 2>&1 &) ; echo started > said.txt');
    await expect.poll(() => works.written(first, 'said.txt')).toBe('started\n');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check all types');

    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);
    expect(checks.running()).toEqual(['unit']);
  });

  test('from a script of its own, it waits too', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).writes('prove.sh', 'cd src && check all types\n');
    await agents.of(second).shell('sh prove.sh');

    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);
    expect(checks.running()).toEqual(['unit']);
  });

  test('one that starts another is one command, and does not wait for itself', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).shell('check all everything with unit');

    await expect.poll(() => checks.running()).toEqual(['everything', 'unit']);
    expect((await api.project()).heavy).toEqual({ limit: 1, running: 1, waiting: 0 });
  });
});

test.describe('the words of a heavy command', () => {
  test('reach the program as the agent wrote them', async ({ works, agents, checks }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).shell(`check all 'the "unit" tests, $HOME and *'`);

    await expect.poll(() => checks.running()).toEqual(['the "unit" tests, $HOME and *']);
  });

  test.describe('when the settings name two of one program', () => {
    test.use({ heavy: { limit: 1, commands: ['check all', 'check one'] } });

    test('are matched against both', async ({ api, works, agents, checks }) => {
      const first = await works.add('Rate-limit the events API per API key');
      const second = await works.add('CSV export for the delivery log');
      await agents.of(first).shell('check one file');
      await expect.poll(() => checks.running()).toEqual(['file']);

      await agents.of(second).shell('check all types');

      await expect
        .poll(async () => (await api.project()).heavy)
        .toEqual({ limit: 1, running: 1, waiting: 1 });
    });
  });
});

test.describe('with room for two', () => {
  test.use({ heavy: { limit: 2, commands: ['check all'] } });

  test('two agents run theirs side by side, and a third waits', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    for (const label of ['one', 'two']) {
      await agents.of(await works.add(`Work ${label}`)).shell(`check all ${label}`);
    }
    await expect.poll(() => checks.running()).toEqual(['one', 'two']);

    await agents.of(await works.add('Work three')).shell('check all three');

    await expect
      .poll(async () => (await api.project()).heavy)
      .toEqual({ limit: 2, running: 2, waiting: 1 });
    expect(checks.running()).toEqual(['one', 'two']);
  });

  test('one agent runs one at a time, and another agent’s goes before its second', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(first).shell('check all types');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);

    await agents.of(second).shell('check all lint');

    await expect.poll(() => checks.running()).toEqual(['lint', 'unit']);
    expect((await api.project()).heavy).toEqual({ limit: 2, running: 2, waiting: 1 });
  });
});

test.describe('a place is free again', () => {
  test('when the command is killed', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(second).shell('check all types');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);

    checks.kill('unit');

    await expect.poll(() => checks.running()).toEqual(['types']);
  });

  test('when an agent gives up on one that waits: the next in line moves up', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(second).shell('check all types & echo $! > waiting.pid; wait');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);
    await agents.of(third).shell('check all lint');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(2);

    process.kill(Number(await works.file(second, 'waiting.pid')), 'SIGTERM');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);
    checks.end('unit');

    await expect.poll(() => checks.running()).toEqual(['lint']);
    expect(checks.started()).toEqual(['unit', 'lint']);
  });
});

test.describe('which commands are heavy', () => {
  test('one that the settings do not name runs at once, whatever else runs', async ({
    api,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check one file');

    await expect.poll(() => checks.running()).toEqual(['file', 'unit']);
    expect((await api.project()).heavy).toEqual({ limit: 1, running: 1, waiting: 0 });
  });

  test.describe('when the settings name a program alone', () => {
    test.use({ heavy: { limit: 1, commands: ['check'] } });

    test('everything it does is heavy', async ({ api, works, agents, checks }) => {
      const first = await works.add('Rate-limit the events API per API key');
      const second = await works.add('CSV export for the delivery log');
      await agents.of(first).shell('check all unit');
      await expect.poll(() => checks.running()).toEqual(['unit']);

      await agents.of(second).shell('check one file');

      await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);
      expect(checks.running()).toEqual(['unit']);
    });
  });

  test.describe('when the settings name none', () => {
    test.use({ heavy: null });

    test('nothing waits, and there is no limit to tell of', async ({
      api,
      works,
      agents,
      checks,
    }) => {
      const first = await works.add('Rate-limit the events API per API key');
      const second = await works.add('CSV export for the delivery log');

      await agents.of(first).shell('check all unit');
      await agents.of(second).shell('check all types');

      await expect.poll(() => checks.running()).toEqual(['types', 'unit']);
      expect((await api.project()).heavy).toBeNull();
    });
  });
});

test.describe('what a piece of work says of its heavy commands', () => {
  test('is each one, and whether it runs or waits', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await agents.of(second).shell('check all types');

    await expect
      .poll(async () => (await api.work(second.id)).heavy)
      .toEqual([{ command: 'check all types', state: 'waiting' }]);
    expect((await api.work(first.id)).heavy).toEqual([
      { command: 'check all unit', state: 'running' },
    ]);
  });

  test('is on its live line while one waits', async ({ api, works, agents, checks }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(second).starts({ tool: 'Bash', title: 'check all types' });

    await agents.of(second).shell('check all types');

    await expect
      .poll(async () => (await api.work(second.id)).live)
      .toBe('Waits for a turn to run check all types. 1 of 1 is running.');
    checks.end('unit');
    await expect.poll(async () => (await api.work(second.id)).live).toBe('Bash check all types');
  });

  test('is announced as it changes', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();

    await agents.of(work).shell('check all unit');

    const isHeavy = (event: ServerEvent) =>
      event.type === 'work' && (event.data as Work).heavy.length > 0;
    expect((await events.next(isHeavy)).data).toMatchObject({
      id: work.id,
      heavy: [{ command: 'check all unit', state: 'running' }],
    });
    events.close();
  });
});

test.describe('when the server goes', () => {
  test('a command that runs goes on to its end', async ({ works, agents, checks, server }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).shell('check all unit > said.txt; echo "exit $?" >> said.txt');
    await expect.poll(() => checks.running()).toEqual(['unit']);

    await server.crashAndRestart();
    checks.end('unit');

    await expect.poll(() => works.written(work, 'said.txt')).toBe('checked unit\nexit 0\n');
  });

  test('one that waits ends without having run, so that they do not all start at once', async ({
    api,
    works,
    agents,
    checks,
    server,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await agents.of(second).shell('check all types 2> said.txt; echo "exit $?" >> said.txt');
    await expect.poll(async () => (await api.project()).heavy?.waiting).toBe(1);

    await server.crashAndRestart();

    await expect.poll(() => works.written(second, 'said.txt')).toContain('exit 75');
    expect(await works.file(second, 'said.txt')).toContain(
      'T-Flow stopped before "check all types" had its turn. It has not run.',
    );
    expect(checks.started()).toEqual(['unit']);
  });
});

test.describe('the settings', () => {
  test('are printed with the others', async ({ cli }) => {
    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(0);
    expect(settings.stdout).toContain('agents.heavy.limit: 1');
    expect(settings.stdout).toContain('agents.heavy.commands: check all');
  });

  test('allow two at once when they name commands and no limit', async ({ project, cli }) => {
    await project.write(
      '.t-flow/settings.yaml',
      'agents:\n  heavy:\n    commands: [check all, npm test]\n',
    );

    const settings = await cli.run('settings');

    expect(settings.stdout).toContain('agents.heavy.limit: 2');
    expect(settings.stdout).toContain('agents.heavy.commands: check all, npm test');
  });

  for (const { what, heavy, named } of [
    { what: 'a limit of none', heavy: '{ limit: 0, commands: [check] }', named: 'limit' },
    { what: 'a limit and no commands', heavy: '{ limit: 2 }', named: 'commands' },
    { what: 'an empty command', heavy: "{ commands: [''] }", named: 'commands' },
    { what: 'a path in place of a program', heavy: '{ commands: [./check] }', named: 'commands' },
  ]) {
    test(`are refused with ${what}, and the problem is named`, async ({ project, cli }) => {
      await project.write('.t-flow/settings.yaml', `agents:\n  heavy: ${heavy}\n`);

      const settings = await cli.run('settings');

      expect(settings.exitCode).toBe(1);
      expect(settings.stderr).toContain(`agents.heavy.${named}`);
    });
  }
});
