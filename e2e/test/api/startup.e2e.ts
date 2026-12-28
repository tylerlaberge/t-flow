import { expect, test } from '../../testers/fixtures.js';

// `t-flow start` in a repository starts one server for it. The server serves the app and its
// API on one address, and reads the flows and the settings of the repository's `.t-flow` folder.

test.describe('starting T-Flow', () => {
  test('says where it listens, and serves the app there', async ({ server, api }) => {
    const page = await api.page('/');

    expect(server.output).toContain(`listening at ${server.url}`);
    expect(page.status).toBe(200);
    expect(page.contentType).toContain('text/html');
    expect(page.body).toContain('<title>T-Flow</title>');
  });

  test('answers a health check with its version', async ({ api }) => {
    expect(await api.health()).toEqual({ status: 'ok', version: '1000' });
  });

  test('serves the app for a page address it does not know, and refuses an unknown API path', async ({
    api,
  }) => {
    const page = await api.page('/work/anything');

    expect(page.contentType).toContain('text/html');
    await expect(api.get('/api/nothing-here')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });

  test('refuses to start outside a git repository', async ({ project, idleServer }) => {
    await project.delete('.git');

    await expect(idleServer.start()).rejects.toThrow(/not a git repository/i);
  });
});

test.describe('the first start in a repository', () => {
  test.use({ flows: null });

  test('brings no flows of its own, and writes no flows file', async ({ project, api }) => {
    const { flows, problem } = await api.flows();

    expect(flows).toEqual([]);
    expect(problem).toBeNull();
    expect(await project.exists('.t-flow/flows.yaml')).toBe(false);
  });

  test('says that there are no flows yet, and where one is added', async ({ server }) => {
    expect(server.output).toContain('No flows yet: add one on the Flows page of the app.');
    expect(server.output).not.toContain('Wrote .t-flow/flows.yaml');
  });
});

test.describe('a later start', () => {
  test('says nothing of flows when the repository has some', async ({ server }) => {
    expect(server.output).not.toContain('No flows yet');
  });

  test('never overwrites the flows file that is there', async ({ project, server }) => {
    const before = await project.read('.t-flow/flows.yaml');

    await server.restart();

    expect(await project.read('.t-flow/flows.yaml')).toBe(before);
    expect(server.output).not.toContain('Wrote .t-flow/flows.yaml');
  });

  test('keeps its own state out of git', async ({ project, works }) => {
    await works.add();

    const untracked = await project.git('status', '--porcelain', '--untracked-files=all');

    expect(untracked.split('\n')).toEqual([
      '?? .t-flow/.gitignore',
      '?? .t-flow/flows.yaml',
      '?? .t-flow/settings.yaml',
    ]);
  });
});

test.describe('one server for a repository', () => {
  test('a second start points at the server that is running, and starts no other', async ({
    server,
    cli,
  }) => {
    const second = await cli.run('start', '--no-open');

    expect(second.exitCode).toBe(0);
    expect(second.stdout).toContain(`already running at ${server.url}`);
  });

  test('status says where the server is', async ({ server, cli }) => {
    const status = await cli.run('status');

    expect(status.exitCode).toBe(0);
    expect(status.stdout).toContain(server.url);
  });

  test('status says so when no server is running', async ({ cli }) => {
    const status = await cli.run('status');

    expect(status.exitCode).toBe(1);
    expect(status.stdout).toContain('T-Flow is not running here.');
  });

  test('stop ends the running server', async ({ server, cli }) => {
    const stop = await cli.run('stop');

    expect(stop.exitCode).toBe(0);
    await expect.poll(() => server.running).toBe(false);
    expect((await cli.run('status')).stdout).toContain('T-Flow is not running here.');
  });

  test('stop says so when there is nothing to stop', async ({ cli }) => {
    const stop = await cli.run('stop');

    expect(stop.exitCode).toBe(1);
    expect(stop.stdout).toContain('T-Flow is not running here.');
  });

  test('a server that was killed does not block the next start', async ({ server, cli }) => {
    await server.kill();

    await server.start();

    expect((await cli.run('status')).stdout).toContain(server.url);
  });
});
