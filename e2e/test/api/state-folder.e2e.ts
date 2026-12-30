import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli, TFlowServer } from '../../testers/server/t-flow-server.js';

// What T-Flow knows says which agents run and on what, and holds all they said. So it is kept in
// the developer's home folder, which no commit, clone or checkout can bring, and for their eyes
// alone. The git folder holds a mark, by which T-Flow knows the copy you trusted from a new one.

/** A start on any free port, as typed. */
const START = ['start', '--port', '0', '--no-open'];

test.describe('what T-Flow knows', () => {
  test.use({ heavy: { limit: 1, commands: ['check all'] } });

  test('is kept in your home folder, and nothing of it in the repository but a mark', async ({
    project,
    works,
  }) => {
    await works.add();

    expect(await project.home.exists('t-flow.db')).toBe(true);
    expect(await project.home.exists('server.json')).toBe(true);
    expect(Object.keys(await project.modesUnder('.git/t-flow'))).toEqual(['.', 'mark']);
    expect(Object.keys(await project.modesUnder('.t-flow'))).toEqual(['.', '.gitignore']);
  });

  test('outlives the repository: with every copy of it gone, the work is there to be read', async ({
    project,
    server,
    works,
    agents,
    others,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).says('Reading the events controller.');
    await server.stop();
    await project.deleteLocalCopy();

    const { api } = await others.startIn(await project.folderOfNoRepository());

    expect((await api.listWork()).map(({ title }) => title)).toEqual([work.title]);
    const { entries } = await api.session(work.id);
    expect(entries.at(-1)).toMatchObject({ text: 'Reading the events controller.' });
  });

  test('is for the developer alone: transcripts, attached files, all of it', async ({
    project,
    api,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    const byYou = await api.attach(work.id, samples.log);
    await agents.of(work).writes('proof.log', 'All passing.\n');
    const byAgent = await agents.of(work).attaches('proof.log');

    const modes = await project.home.modes();

    expect(modes).toMatchObject({
      '.': '700',
      't-flow.db': '600',
      't-flow.db-wal': '600',
      'server.json': '600',
      key: '600',
      files: '700',
      [`files/${byYou.id}`]: '700',
      [`files/${byYou.id}/vitest-dlq.log`]: '600',
      [`files/${byAgent.id}/proof.log`]: '600',
      'heavy/shell.sh': '600',
      'heavy/bin/check': '700',
    });
    expect(Object.entries(modes).filter(([, mode]) => !mode.endsWith('00'))).toEqual([]);
    expect(await project.modesUnder('.git/t-flow')).toEqual({ '.': '700', mark: '600' });
  });
});

test.describe('a repository with two checkouts', () => {
  test('has one server: a command in either finds it', async ({ project, server }) => {
    const beside = new TFlowCli(await project.checkOutBeside('beside'));

    const status = await beside.run('status');
    const start = await beside.run(...START);
    const stop = await beside.run('stop');

    expect(status.stdout).toContain(`T-Flow is running at ${server.url}`);
    expect(start.stdout).toContain(`T-Flow is already running at ${server.url}`);
    expect(stop.stdout).toContain(`Stopped T-Flow at ${server.url}`);
    await expect.poll(() => server.running).toBe(false);
  });

  test('has one board: work added from one is there when T-Flow starts in the other', async ({
    project,
    server,
    works,
  }) => {
    await works.addAt('Approve the plan', { description: 'CSV export for the delivery log' });
    await server.stop();
    await project.commitEverything();
    const beside = new TFlowServer(await project.checkOutBeside('beside'), { allowBypass: false });

    await beside.start();

    const board = await new ApiClient(beside).listWork();
    await beside.shutDown();
    expect(board.map(({ title, state }) => [title, state])).toEqual([
      ['CSV export for the delivery log', 'waiting'],
    ]);
  });
});

test.describe('a copy of the whole repository, made while T-Flow runs in it', () => {
  test('is another repository on the same board: it has none of the work, and work of its own', async ({
    project,
    api,
    works,
  }) => {
    const work = await works.add();
    const copy = await project.copy();

    await new TFlowCli(copy).start('--no-open');
    await api.in('copy').trust();
    const own = await api.in('copy').addWork({ description: 'Bump Node to 22' });

    expect((await api.listWork()).map(({ id, repository }) => [id, repository])).toEqual([
      [work.id, 'switchyard'],
      [own.id, 'copy'],
    ]);
    expect((await api.repositories()).map(({ id, directory }) => [id, directory])).toEqual([
      ['switchyard', project.directory],
      ['copy', copy.directory],
    ]);
  });
});

test.describe('a link where T-Flow would write', () => {
  test('.t-flow/.gitignore: is refused, and what it leads to is as it was', async ({
    project,
    cli,
  }) => {
    const theirs = project.outside('profile');
    await writeFile(theirs, 'export EDITOR=vim\n');
    await project.link('.t-flow/.gitignore', theirs);

    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/.gitignore is a symbolic link');
    expect(await readFile(theirs, 'utf8')).toBe('export EDITOR=vim\n');
  });

  for (const folder of ['.t-flow', '.t-flow/worktrees']) {
    test(`${folder}, to a folder: is refused, and nothing is put there`, async ({
      project,
      cli,
    }) => {
      const theirs = project.outside('theirs');
      await mkdir(theirs);
      await writeFile(join(theirs, 'notes.txt'), 'Mine.\n');
      await project.link(folder, theirs);

      const start = await cli.run(...START);

      expect(start.exitCode).toBe(1);
      expect(start.stderr).toContain(`${folder} is a symbolic link`);
      expect(await readdir(theirs)).toEqual(['notes.txt']);
      expect(await project.exists('.git/t-flow')).toBe(false);
    });
  }
});

test.describe('the ignore file in .t-flow', () => {
  const ignoreFile = '.t-flow/.gitignore';

  test('hides the worktrees', async ({ project, server }) => {
    await server.stop();
    await project.write('.t-flow/worktrees/tf-1/README.md', '# switchyard\n');

    expect(await project.git('status', '--porcelain', '--untracked-files=all')).not.toContain(
      'worktrees',
    );
  });

  test('is written again only when it says something else', async ({ project, server }) => {
    const first = await stat(project.path(ignoreFile));
    await server.restart();
    const second = await stat(project.path(ignoreFile));
    await project.write(ignoreFile, '');

    await server.restart();

    expect(second.mtimeMs).toBe(first.mtimeMs);
    expect(await project.read(ignoreFile)).toBe('worktrees/\n');
  });
});
