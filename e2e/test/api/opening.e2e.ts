import { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli, type TFlowServer } from '../../testers/server/t-flow-server.js';

// `t-flow start` opens the app in the browser. The address it gives the browser is an argument of
// a running program, which every user of the machine can read, so it holds no key: it holds a pass
// that works once, and for two minutes. The address with the key is only printed. Either also says
// which repository T-Flow was opened in, so that the app can tell its work from the rest.

/** What a browser that has no key gets for an address, before it goes on. */
async function visit(server: TFlowServer, address: string) {
  const { pathname, search } = new URL(address);
  const nobody = new ApiClient({ url: server.url, cookie: null });
  const answer = await nobody.fetch(`${pathname}${search}`, { redirect: 'manual' });
  return {
    status: answer.status,
    location: answer.headers.get('location'),
    cookie: answer.headers.get('set-cookie'),
  };
}

test.describe('the address that start opens in the browser', () => {
  test.use({ opensBrowser: true });

  test('holds a pass and not the key, which only the terminal shows', async ({
    project,
    server,
  }) => {
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();

    expect(opened).toMatch(/^http:\/\/localhost:\d+\/\?pass=[\w-]{43}&in=switchyard$/);
    expect(opened).not.toContain(server.key);
    expect(server.output).not.toContain(new URL(opened).searchParams.get('pass'));
    expect(server.output).toContain(`Open it at ${server.url}/?key=${server.key}`);
  });

  test('gives the browser the key in a cookie, once', async ({ project, server }) => {
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();

    const first = await visit(server, opened);
    const second = await visit(server, opened);

    expect(first).toEqual({
      status: 303,
      location: `${server.url}/?in=switchyard`,
      cookie: expect.stringContaining(`${server.cookie.name}=${server.key}; `),
    });
    expect(second).toEqual({
      status: 303,
      location: `${server.url}/?in=switchyard`,
      cookie: null,
    });
  });

  test('opens nothing at the next server', async ({ project, server }) => {
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();

    await server.restart();

    expect((await visit(server, opened)).cookie).toBeNull();
  });
});

test.describe('a server started with --no-open', () => {
  test('opens nothing, and takes no pass', async ({ project, server }) => {
    const made = 'A'.repeat(43);

    expect((await visit(server, `${server.url}/?pass=${made}`)).cookie).toBeNull();
    expect((await visit(server, `${server.url}/?pass=${server.key}`)).cookie).toBeNull();
    expect(await project.addressesOpened()).toEqual([]);
  });
});

test.describe('t-flow status, with a check that failed at the start', () => {
  test('says which, and how to put it right', async ({ project, server }) => {
    const empty = await project.another('empty');
    await empty.git('checkout', '--quiet', '--orphan', 'nothing-committed');
    const cli = new TFlowCli(empty);
    await cli.start('--no-open');

    const status = await cli.run('status');

    expect(status.exitCode).toBe(0);
    expect(status.stdout.trim().split('\n')).toEqual([
      `T-Flow is running at ${server.url}`,
      `Open it at ${server.urlWithKey.replace('in=switchyard', 'in=empty')}`,
      'A check failed when it started: git worktrees need a first commit in this repository',
    ]);
  });
});
