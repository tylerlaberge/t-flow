import { request as httpRequest } from 'node:http';
import { ApiClient, type Reached } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli, type TFlowServer } from '../../testers/server/t-flow-server.js';

// T-Flow runs commands for whoever can reach its API, and the API can approve a gate. So being on
// this machine is not enough: every request shows T-Flow's key, which only the developer's browser
// is given. There is one, as there is one server, and it is kept with the board and in no
// repository. Another user of the machine, a stray program and an agent that would approve its own
// work are all told no.

const NO_KEY = { status: 401, code: 'no_key' };

/** A caller that found the server and shows this for a key, or nothing. */
const callerWith = (server: TFlowServer, key: string | null) => {
  const reached: Reached = {
    url: server.url,
    cookie: key === null ? null : { name: server.cookie.name, value: key },
  };
  return new ApiClient(reached);
};

test.describe('a caller without the key', () => {
  test('reads nothing: not the board, not a session, not even that the server is well', async ({
    server,
    works,
  }) => {
    const work = await works.add();
    const stranger = callerWith(server, null);

    await expect(stranger.listWork()).rejects.toMatchObject(NO_KEY);
    await expect(stranger.session(work.id)).rejects.toMatchObject(NO_KEY);
    await expect(stranger.project()).rejects.toMatchObject(NO_KEY);
    await expect(stranger.health()).rejects.toMatchObject(NO_KEY);
  });

  test('is told how to open T-Flow with it', async ({ server }) => {
    await expect(callerWith(server, null).project()).rejects.toThrow(/t-flow status/);
  });

  test('starts no agent, and sends no file', async ({ server, api, samples }) => {
    const stranger = callerWith(server, null);

    await expect(stranger.addWork({ description: 'Run whatever I say' })).rejects.toMatchObject(
      NO_KEY,
    );
    await expect(stranger.upload(samples.log)).rejects.toMatchObject(NO_KEY);

    expect(await api.listWork()).toEqual([]);
  });

  test('approves nothing and answers nothing, though it knows the work', async ({
    server,
    api,
    works,
    agents,
  }) => {
    const atGate = await works.addAt('Approve the plan');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asksPermission({ tool: 'Bash', title: 'rm -rf /' });
    const stranger = callerWith(server, null);

    await expect(stranger.approve(atGate.id)).rejects.toMatchObject(NO_KEY);
    await expect(stranger.answer(asking.id, { option: 'Allow once' })).rejects.toMatchObject(
      NO_KEY,
    );

    expect((await api.work(atGate.id)).state).toBe('waiting');
    expect((await api.work(asking.id)).state).toBe('asking');
  });

  test('hears no events, and gets no attached file', async ({ server, api, works, samples }) => {
    const work = await works.add();
    const attached = await api.attach(work.id, samples.log);
    const stranger = callerWith(server, null);

    const events = await stranger.fetch('/api/events');
    const file = await stranger.download(attached);

    expect([events.status, events.headers.get('content-type')]).toEqual([
      401,
      expect.stringContaining('application/json'),
    ]);
    expect(file.status).toBe(401);
    expect(file.bytes.toString()).toContain('no_key');
  });

  test('pulls no puppet’s strings', async ({ server, works }) => {
    const work = await works.add();
    const stranger = callerWith(server, null);

    await expect(
      stranger.post(`/puppet/agents/${work.id}/acts`, { act: 'shell', command: 'true' }),
    ).rejects.toMatchObject(NO_KEY);
    await expect(stranger.post('/puppet/plan', { usage: null })).rejects.toMatchObject(NO_KEY);
  });

  test('is refused however it spells the address, and whether the address exists or not', async ({
    server,
  }) => {
    const stranger = callerWith(server, null);

    for (const path of ['/%61pi/project', '/api/%70roject', '/api/project/', '/api/nothing-here']) {
      expect([path, (await stranger.fetch(path)).status]).toEqual([path, 401]);
    }
    expect((await stranger.fetch('/api/project', { method: 'HEAD' })).status).toBe(401);
    expect((await stranger.fetch(`/api/project?key=${server.key}`)).status).toBe(401);
  });

  test('still gets the page, which is the same for everybody and knows nothing', async ({
    server,
  }) => {
    const page = await callerWith(server, null).page('/work/anything');

    expect(page.status).toBe(200);
    expect(page.body).toContain('<title>T-Flow</title>');
  });

  test('is refused as one of another site when it is that too', async ({ server }) => {
    const stranger = callerWith(server, null);

    await expect(
      stranger
        .fetch('/api/project', { headers: { origin: 'https://attacker.example' } })
        .then((answer) => answer.json()),
    ).resolves.toMatchObject({ error: { code: 'not_this_server' } });
  });
});

test.describe('a caller with a key that is not the one', () => {
  test('is refused as one without', async ({ server }) => {
    const nearly = `${server.key.slice(0, -1)}${server.key.endsWith('A') ? 'B' : 'A'}`;

    for (const key of [nearly, `${server.key}A`, 'x', '']) {
      await expect(callerWith(server, key).project()).rejects.toMatchObject(NO_KEY);
    }
  });

  test('is refused when the key is right and the cookie is of another port', async ({ server }) => {
    const port = Number(new URL(server.url).port);
    const other = { name: `t-flow-key-${port + 1}`, value: server.key };

    await expect(new ApiClient({ url: server.url, cookie: other }).project()).rejects.toMatchObject(
      NO_KEY,
    );
  });
});

test.describe('the key', () => {
  test('is 32 random bytes, and opens the board from every repository', async ({
    project,
    server,
  }) => {
    const other = new TFlowCli(await project.another('ledger'));

    const start = await other.start('--no-open');

    expect(Buffer.from(server.key, 'base64url')).toHaveLength(32);
    expect(start.stdout).toContain(`Open it at ${server.url}/?key=${server.key}&in=ledger`);
  });

  test('is another for another home folder: no two developers have the same', async ({
    project,
    server,
    others,
  }) => {
    const { key } = server;
    await server.stop();
    project.tFlowHomeIs(project.outside('of-another-developer'));
    await project.home.write('settings.yaml', 'agents:\n  runtime: puppet\n');

    const theirs = await others.startIn(project);

    expect(theirs.server.key).not.toBe(key);
  });

  test('is the same after a restart, and after a crash', async ({ server }) => {
    const { key } = server;

    await server.restart();
    expect(server.key).toBe(key);
    await server.crashAndRestart();

    expect(server.key).toBe(key);
  });

  test('is kept in a file of its own, for the developer alone', async ({ project, server }) => {
    expect((await project.home.modes()).key).toBe('600');
    expect((await project.home.read('key')).trim()).toBe(server.key);
    expect(await project.exists('.git/t-flow/key')).toBe(false);
  });

  test('is made anew when its file is deleted, and the one before opens nothing', async ({
    project,
    server,
  }) => {
    const before = server.key;
    await server.stop();
    await project.home.delete('key');

    await server.start();

    expect(server.key).not.toBe(before);
    await expect(callerWith(server, before).project()).rejects.toMatchObject(NO_KEY);
  });
});

test.describe('a page address that carries the key', () => {
  /** Asks for a page as a browser does, and stops at the first answer. */
  const visit = (server: TFlowServer, path: string) =>
    callerWith(server, null).fetch(path, { redirect: 'manual' });

  test('gives the browser a cookie, and sends it on to the same address without the key', async ({
    server,
  }) => {
    const answer = await visit(server, `/work/w1?tab=history&key=${server.key}`);
    const [cookie, ...attributes] = (answer.headers.get('set-cookie') ?? '').split('; ');

    expect(answer.status).toBe(303);
    expect(answer.headers.get('location')).toBe(`${server.url}/work/w1?tab=history`);
    expect(answer.headers.get('cache-control')).toBe('no-store');
    expect(cookie).toBe(`t-flow-key-${new URL(server.url).port}=${server.key}`);
    expect(attributes.sort()).toEqual([
      'HttpOnly',
      'Max-Age=31536000',
      'Path=/',
      'SameSite=Strict',
    ]);
  });

  test('gives nothing for a key that is not the one, and takes it out of the address all the same', async ({
    server,
  }) => {
    const answer = await visit(server, '/?key=not-the-key');

    expect(answer.status).toBe(303);
    expect(answer.headers.get('location')).toBe(`${server.url}/`);
    expect(answer.headers.get('set-cookie')).toBeNull();
  });

  test('sends nobody to another site', async ({ server }) => {
    const { hostname, port } = new URL(server.url);
    // As a raw request: fetch would take the two slashes for another site itself.
    const location = await new Promise<string | undefined>((resolve, reject) => {
      const path = `//attacker.example/?key=${server.key}`;
      httpRequest({ hostname, port, path }, (answer) => {
        answer.resume();
        resolve(answer.headers.location);
      })
        .on('error', reject)
        .end();
    });

    expect(location).toBe(`${server.url}//attacker.example/`);
  });

  test('is not needed again: the cookie it gave opens the API', async ({ server }) => {
    const answer = await visit(server, `/?key=${server.key}`);
    const [name = '', value = ''] =
      (answer.headers.get('set-cookie') ?? '').split(';')[0]?.split('=') ?? [];

    const { directory } = await new ApiClient({
      url: server.url,
      cookie: { name, value },
    }).project();

    expect(directory).toBeTruthy();
  });
});

test.describe('the commands', () => {
  test('start prints the address with the key on a line after the one that says it listens', async ({
    server,
  }) => {
    expect(server.output.trim().split('\n').slice(-2)).toEqual([
      `T-Flow is listening at ${server.url}`,
      `Open it at ${server.url}/?key=${server.key}&in=switchyard`,
    ]);
  });

  test('status, and a second start, print where it runs and the address with the key', async ({
    server,
    cli,
  }) => {
    const status = await cli.run('status');
    const start = await cli.run('start', '--no-open');

    expect(status.stdout.trim().split('\n')).toEqual([
      `T-Flow is running at ${server.url}`,
      `Open it at ${server.urlWithKey}`,
    ]);
    expect(start.stdout.trim().split('\n')).toEqual([
      `T-Flow is already running at ${server.url}`,
      `Open it at ${server.urlWithKey}`,
    ]);
  });

  test('status before T-Flow ever ran makes no key', async ({ project }) => {
    await new TFlowCli(project).run('status');

    expect(await project.home.exists('key')).toBe(false);
    expect(await project.exists('.git/t-flow')).toBe(false);
  });
});

test.describe('an agent', () => {
  test.use({ heavy: { limit: 1, commands: ['check all'] } });

  test('is not given the key: not in what it is told, and not in its environment', async ({
    server,
    works,
    agents,
    project,
  }) => {
    const work = await works.add();
    await agents.of(work).shell('env > environment.txt; echo done > written.txt');
    await expect.poll(() => works.file(work, 'written.txt').catch(() => '')).toBe('done\n');

    const told = await agents.of(work).told();

    expect(await works.file(work, 'environment.txt')).toContain('T_FLOW_WORK=');
    expect(await works.file(work, 'environment.txt')).not.toContain(server.key);
    expect(JSON.stringify(told)).not.toContain(server.key);
    expect(await project.home.exists('server.json')).toBe(true);
    expect(await project.home.read('server.json')).not.toContain(server.key);
  });

  test('approves nothing with what its shell has', async ({ server, api, works, agents }) => {
    const work = await works.addAt('Approve the plan');
    const other = await works.add('CSV export for the delivery log');
    const approve = `${server.url}/api/work/${work.id}/approve`;
    const turnKey = `$(sed -n 's/.*"turnKey": "\\(.*\\)".*/\\1/p' "$T_FLOW_SERVER_FILE")`;

    await agents
      .of(other)
      .shell(
        [
          `curl -s -X POST ${approve} > plain.txt`,
          `curl -s -X POST -H "authorization: Bearer ${turnKey}" ${approve} > with-turn-key.txt`,
          `curl -s -X POST -H "cookie: ${server.cookie.name}=${turnKey}" ${approve} > as-cookie.txt`,
          'echo done > written.txt',
        ].join('\n'),
      );
    await expect.poll(() => works.file(other, 'written.txt').catch(() => '')).toBe('done\n');

    for (const answer of ['plain.txt', 'with-turn-key.txt', 'as-cookie.txt']) {
      expect(await works.file(other, answer)).toContain('no_key');
    }
    expect((await api.work(work.id)).state).toBe('waiting');
  });

  test('has its heavy commands take turns all the same, which no stranger can ask for', async ({
    server,
    works,
    agents,
    checks,
  }) => {
    const work = await works.add();

    await agents.of(work).shell('check all unit');

    await expect.poll(() => checks.running()).toEqual(['unit']);
    await expect(
      callerWith(server, null).post('/api/heavy-commands', { work: work.id, command: 'check all' }),
    ).rejects.toMatchObject(NO_KEY);
  });
});
