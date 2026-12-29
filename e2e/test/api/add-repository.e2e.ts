import { ApiClient } from '../../testers/api/api-client.js';
import type { KnownRepository } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import type { TempProject } from '../../testers/project/temp-project.js';

// A repository is put on the board by typing `t-flow start` in it, or from the app, by its folder.
// Either way it is on the same board, and nothing runs in it before you say that you trust it.
//
// The link of an issue says which repository the issue is in. T-Flow finds that one on the board by
// its remotes, so that work can start where the issue is.

const ids = (repositories: KnownRepository[]) => repositories.map(({ id }) => id);

test.describe('a repository, put on the board by its folder', () => {
  test('is there at once, and not trusted: it takes no work before you say so', async ({
    api,
    project,
  }) => {
    const ledger = await project.another('ledger');

    const { repository } = await api.openRepository(ledger.directory);

    expect(repository).toEqual({
      id: 'ledger',
      name: 'quietloop/ledger',
      directory: ledger.directory,
      standing: 'not-trusted',
    });
    expect(ids(await api.repositories())).toEqual(['switchyard', 'ledger']);
    await expect(
      api.in('ledger').addWork({ description: 'Write a greeting' }),
    ).rejects.toMatchObject({ code: 'not_trusted' });
    expect(await ledger.worktrees()).toEqual([]);
  });

  test('may be named from your home folder, with a ~', async ({ api, project }) => {
    const ledger = await project.another('home/code/ledger');

    const { repository } = await api.openRepository('~/code/ledger');

    expect(repository).toMatchObject({ id: 'ledger', directory: ledger.directory });
  });

  test('is the one that any folder inside of it is in', async ({ api, project }) => {
    const ledger = await project.another('ledger');

    const { repository } = await api.openRepository(ledger.path('src/delivery'));

    expect(repository).toMatchObject({ id: 'ledger', directory: ledger.directory });
  });

  test('is there once, however often it is added', async ({ api, project }) => {
    const ledger = await project.another('ledger');
    await api.openRepository(ledger.directory);
    await api.in('ledger').trust();

    const { repository } = await api.openRepository(ledger.directory);

    expect(repository).toMatchObject({ id: 'ledger', standing: 'ready' });
    expect(ids(await api.repositories())).toEqual(['switchyard', 'ledger']);
  });

  for (const [what, folderOf, code, why] of [
    [
      'a folder that is in no repository',
      async (project: TempProject) => (await project.folderOfNoRepository()).directory,
      'cannot_open',
      'is not a git repository',
    ],
    [
      'a folder that is not there',
      async (project: TempProject) => project.outside('nowhere'),
      'cannot_open',
      'There is no folder',
    ],
    [
      'a file',
      async (project: TempProject) => project.path('README.md'),
      'cannot_open',
      'is a file, and not a folder',
    ],
    [
      'a folder named from no beginning',
      async () => 'code/ledger',
      'invalid_input',
      'Give the whole path of the folder, from / or from ~/',
    ],
  ] as const) {
    test(`is refused when it is ${what}, with why, and the board stays as it was`, async ({
      api,
      project,
    }) => {
      const folder = await folderOf(project);

      await expect(api.openRepository(folder)).rejects.toMatchObject({ code });
      await expect(api.openRepository(folder)).rejects.toThrow(why);

      expect(ids(await api.repositories())).toEqual(['switchyard']);
    });
  }

  test('takes the key: a program without it adds none', async ({ api, project, server }) => {
    const ledger = await project.another('ledger');
    const nobody = new ApiClient({ url: server.url, cookie: null });

    await expect(nobody.openRepository(ledger.directory)).rejects.toMatchObject({
      status: 401,
      code: 'no_key',
    });

    expect(ids(await api.repositories())).toEqual(['switchyard']);
  });
});

test.describe('the repository that a link is of', () => {
  /** Another repository of yours on the board, with this for its remote. */
  async function onTheBoard(api: ApiClient, project: TempProject, remote: string, name = 'ledger') {
    const other = await project.another(name);
    await other.git('remote', 'set-url', 'origin', remote);
    await api.openRepository(other.directory);
    await api.in(other.id).trust();
    return other;
  }

  for (const [what, link, name] of [
    ['an issue on GitHub', 'https://github.com/quietloop/ledger/issues/12', 'quietloop/ledger'],
    ['a pull request', 'https://github.com/quietloop/ledger/pull/40/files', 'quietloop/ledger'],
  ] as const) {
    test(`is told of ${what}`, async ({ api, ledger: _ }) => {
      expect((await api.in('switchyard').link(link)).repository).toEqual({
        name,
        known: ['ledger'],
      });
    });
  }

  for (const [what, remote, link] of [
    [
      'ssh, as git clone writes it',
      'git@github.com:quietloop/ledger.git',
      'https://github.com/quietloop/ledger/issues/12',
    ],
    [
      'https, without .git',
      'https://github.com/quietloop/ledger',
      'https://github.com/quietloop/ledger/issues/12',
    ],
    [
      'https with a user, in other letters',
      'https://dana@github.com/Quietloop/Ledger.git',
      'https://github.com/quietloop/ledger/issues/12',
    ],
    [
      'a GitLab of your own, in a group of a group',
      'git@git.acme.dev:platform/billing/ledger.git',
      'https://git.acme.dev/platform/billing/ledger/-/issues/12',
    ],
    [
      'that GitLab, with a port for ssh',
      'ssh://git@git.acme.dev:2222/platform/billing/ledger.git',
      'https://git.acme.dev/platform/billing/ledger/-/merge_requests/34',
    ],
  ] as const) {
    test(`is found by its remote: ${what}`, async ({ api, project }) => {
      await onTheBoard(api, project, remote);

      expect((await api.in('switchyard').link(link)).repository?.known).toEqual(['ledger']);
    });
  }

  test('is your fork too, when that has the repository for another remote', async ({
    api,
    project,
  }) => {
    const fork = await onTheBoard(api, project, 'git@github.com:dana/ledger.git');
    await fork.git('remote', 'add', 'upstream', 'https://github.com/quietloop/ledger.git');

    const { repository } = await api
      .in('switchyard')
      .link('https://github.com/quietloop/ledger/issues/12');

    expect(repository).toEqual({ name: 'quietloop/ledger', known: ['ledger'] });
  });

  test('is each copy, when you cloned it twice', async ({ api, project }) => {
    const remote = 'git@github.com:quietloop/ledger.git';
    await onTheBoard(api, project, remote);
    await onTheBoard(api, project, remote, 'ledger-for-reviews');

    const { repository } = await api
      .in('switchyard')
      .link('https://github.com/quietloop/ledger/issues/12');

    expect(repository?.known).toEqual(['ledger', 'ledger-for-reviews']);
  });

  test('is told when it is not on the board, by the name it has there', async ({ api }) => {
    const { repository } = await api.link('https://github.com/quietloop/ledger/issues/12');

    expect(repository).toEqual({ name: 'quietloop/ledger', known: [] });
  });

  test('is not one that has the same name on another site', async ({ api, project }) => {
    await onTheBoard(api, project, 'git@gitlab.com:quietloop/ledger.git');

    const { repository } = await api
      .in('switchyard')
      .link('https://github.com/quietloop/ledger/issues/12');

    expect(repository?.known).toEqual([]);
  });

  for (const [what, link] of [
    ['a Jira ticket', 'https://acme.atlassian.net/browse/PAY-123'],
    ['any other page', 'https://linear.app/acme/issue/ENG-42'],
  ] as const) {
    test(`is nobody’s to tell from ${what}`, async ({ api }) => {
      expect((await api.link(link)).repository).toBeNull();
    });
  }
});

test.describe('a link that is looked at before you say which repository the work is for', () => {
  test('gets the branch it would have in its own', async ({ api, ledger }) => {
    await ledger.project.git('branch', 'tf/12');

    const preview = await api.link('https://github.com/quietloop/ledger/issues/12');

    expect(preview).toMatchObject({ name: '#12', branch: 'tf/12-2' });
  });

  test('gets none yet when it is of no repository on the board', async ({ api, ledger: _ }) => {
    const preview = await api.link('https://acme.atlassian.net/browse/PAY-123');

    expect(preview).toMatchObject({ name: 'PAY-123', branch: null });
  });
});
