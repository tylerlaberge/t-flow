import { expect, test } from '../../testers/fixtures.js';
import { pathExists } from '../../testers/project/temp-project.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// `t-flow start` starts one server for the developer, from whichever folder it is typed in. The
// server serves the app and its API on one address, and keeps the board, the flows and the settings
// in the developer's home folder.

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

  test('works outside a git repository too: the board is yours, and not a repository’s', async ({
    project,
    others,
  }) => {
    const { server, api } = await others.startIn(await project.folderOfNoRepository());

    expect(server.output).toContain(`T-Flow is listening at ${server.url}`);
    expect((await api.page('/')).status).toBe(200);
    expect(await api.listWork()).toEqual([]);
  });
});

test.describe('the first start in a repository', () => {
  test.use({ flows: null });

  test('brings no flows of its own, and writes no flows file', async ({ project, api }) => {
    const { flows, problem } = await api.flows();

    expect(flows).toEqual([]);
    expect(problem).toBeNull();
    expect(await pathExists(project.flowsPath)).toBe(false);
  });

  test('says that there are no flows yet, and where one is added', async ({ server }) => {
    expect(server.output).toContain('No flows yet: add one on the Flows page of the app.');
    expect(server.output).not.toMatch(/Wrote .*flows\.yaml/);
  });
});

test.describe('a later start', () => {
  test('says nothing of flows when the repository has some', async ({ server }) => {
    expect(server.output).not.toContain('No flows yet');
  });

  test('never overwrites the flows file that is there', async ({ project, server }) => {
    const before = await project.readFlows();

    await server.restart();

    expect(await project.readFlows()).toBe(before);
    expect(server.output).not.toMatch(/Wrote .*flows\.yaml/);
  });

  test('keeps its own state out of git', async ({ project, works }) => {
    await works.add();

    const untracked = await project.git('status', '--porcelain', '--untracked-files=all');

    expect(untracked.split('\n')).toEqual(['?? .t-flow/.gitignore']);
  });
});

test.describe('one server for the developer', () => {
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

  test('status and stop find it from another repository, and from a folder that is none', async ({
    project,
    server,
  }) => {
    const inAnother = new TFlowCli(await project.another('ledger'));
    const inNone = new TFlowCli(await project.folderOfNoRepository());

    const status = await inAnother.run('status');
    const stop = await inNone.run('stop');

    expect(status.exitCode).toBe(0);
    expect(status.stdout).toContain(`T-Flow is running at ${server.url}`);
    expect(stop.exitCode).toBe(0);
    expect(stop.stdout).toContain(`Stopped T-Flow at ${server.url}`);
    await expect.poll(() => server.running).toBe(false);
  });

  test('status adds no repository to the board: only a start does', async ({ project, api }) => {
    await new TFlowCli(await project.another('ledger')).run('status');

    expect((await api.repositories()).map(({ id }) => id)).toEqual(['switchyard']);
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
