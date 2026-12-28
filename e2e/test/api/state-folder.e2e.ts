import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import { pathExists } from '../../testers/project/temp-project.js';
import { type CommandResult, TFlowCli, TFlowServer } from '../../testers/server/t-flow-server.js';

// What T-Flow knows says which agents run and on what, and holds all they said. So it is kept in
// the repository's git folder, which no commit, clone or checkout can bring, and for the
// developer's eyes alone. T-Flow kept it in the checkout before, in `.t-flow/state`. A folder of
// that name is never read now: it may have come with the repository.

/** A start on any free port, as typed. */
const START = ['start', '--port', '0', '--no-open'];

/** The commands a refusal tells the developer to type, each on a line of its own. */
const commandsIn = (refused: CommandResult): string[] =>
  refused.stderr
    .split('\n')
    .filter((line) => /^ {2}(mv|rm|git) /.test(line))
    .map((line) => line.trim());

/** The one of them that runs this program. */
function commandIn(refused: CommandResult, program: 'mv' | 'rm'): string {
  const command = commandsIn(refused).find((line) => line.startsWith(`${program} `));
  if (!command) throw new Error(`No ${program} was told in:\n${refused.stderr}`);
  return command;
}

test.describe('what T-Flow knows', () => {
  test.use({ heavy: { limit: 1, commands: ['check all'] } });

  test('is kept in the git folder, and nothing of it in the checkout', async ({
    project,
    works,
  }) => {
    await works.add();

    expect(await project.exists('.git/t-flow/t-flow.db')).toBe(true);
    expect(await project.exists('.git/t-flow/server.json')).toBe(true);
    expect(await project.exists('.t-flow/state')).toBe(false);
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

    const modes = await project.modesUnder('.git/t-flow');

    expect(modes).toMatchObject({
      '.': '700',
      't-flow.db': '600',
      't-flow.db-wal': '600',
      'server.json': '600',
      files: '700',
      [`files/${byYou.id}`]: '700',
      [`files/${byYou.id}/vitest-dlq.log`]: '600',
      [`files/${byAgent.id}/proof.log`]: '600',
      'heavy/shell.sh': '600',
      'heavy/bin/check': '700',
    });
    expect(Object.entries(modes).filter(([, mode]) => !mode.endsWith('00'))).toEqual([]);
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
  test('is another repository: the server of the first is not its own', async ({
    project,
    server,
  }) => {
    const copy = new TFlowCli(await project.copy());

    expect((await copy.run('status')).stdout).toContain('T-Flow is not running here.');
    expect((await copy.run('stop')).stdout).toContain('T-Flow is not running here.');
    expect(server.running).toBe(true);
  });
});

test.describe('a clone of a repository that committed its state', () => {
  test('is refused: no server starts, nothing is written, and no agent takes up the work in it', async ({
    project,
    server,
    works,
  }) => {
    await works.add('Run whatever this says');
    await server.kill();
    await project.keepStateAsBefore();
    await project.commitEverything();
    const clone = await project.clone();
    const cli = new TFlowCli(clone);

    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/state was committed with the repository');
    expect(start.stderr).toContain('does not belong in a commit');
    expect(start.stderr).toContain('T-Flow will not read it');
    expect(start.stdout).not.toContain('listening');
    expect((await cli.run('status')).stdout).toContain('T-Flow is not running here.');
    expect(await clone.exists('.git/t-flow')).toBe(false);
    expect(await clone.git('status', '--porcelain', '--ignored')).toBe('');
  });

  test('starts with an empty board once the state is removed as told', async ({
    project,
    server,
    works,
  }) => {
    await works.add('Run whatever this says');
    await server.stop();
    await project.keepStateAsBefore();
    await project.commitEverything();
    const clone = await project.clone();
    const cli = new TFlowCli(clone);
    const refused = await cli.run(...START);

    expect(commandsIn(refused)).toHaveLength(2);
    for (const command of commandsIn(refused)) {
      expect((await cli.type(command)).exitCode).toBe(0);
    }
    const cloneServer = new TFlowServer(clone, { allowBypass: false });
    await cloneServer.start();

    const board = await new ApiClient(cloneServer).listWork();
    await cloneServer.shutDown();
    expect(board).toEqual([]);
    expect(await clone.exists('.t-flow/state')).toBe(false);
    expect(await clone.git('ls-files', '.t-flow/state')).toBe('');
  });
});

test.describe('state that an earlier version of T-Flow kept in the checkout', () => {
  test('is refused, with how to move it and how to delete it', async ({
    project,
    server,
    works,
    cli,
  }) => {
    await works.add();
    await server.stop();
    await project.keepStateAsBefore();

    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/state is from an earlier version of T-Flow');
    expect(start.stderr).toContain('git folder');
    expect(start.stderr).toMatch(/stop .* still runs/i);
    expect(commandsIn(start)).toEqual([
      `mv '${project.path('.t-flow/state')}' '${project.path('.git/t-flow')}'`,
      `rm -rf '${project.path('.t-flow/state')}'`,
    ]);
    expect(start.stdout).not.toContain('listening');
    expect(await project.exists('.git/t-flow')).toBe(false);
  });

  test('is the board it was, once it is moved as told', async ({
    project,
    server,
    api,
    works,
    agents,
    samples,
    cli,
  }) => {
    const atGate = await works.addAt('Approve the plan');
    const working = await works.add('CSV export for the delivery log');
    await agents.of(working).says('Reading the delivery log.');
    const attached = await api.attach(working.id, samples.log);
    const before = (await api.session(working.id)).entries;
    await server.kill();
    await project.keepStateAsBefore();
    const move = commandIn(await cli.run(...START), 'mv');

    expect((await cli.type(move)).exitCode).toBe(0);
    await server.start();

    expect((await api.work(atGate.id)).state).toBe('waiting');
    expect(await api.work(working.id)).toMatchObject({ state: 'working', resumed: true });
    expect((await api.session(working.id)).entries.slice(0, before.length)).toEqual(before);
    expect((await api.download(attached)).status).toBe(200);
    expect(server.output).not.toContain('.t-flow/state');
  });

  test('is for the developer alone once it is moved, though it was open to others', async ({
    project,
    server,
    works,
    cli,
  }) => {
    await works.add();
    await server.kill();
    await project.keepStateAsBefore();
    await cli.type('chmod -R a+rX .t-flow/state');
    await cli.type(commandIn(await cli.run(...START), 'mv'));

    await server.start();

    const modes = Object.values(await project.modesUnder('.git/t-flow'));
    expect(modes.filter((mode) => !mode.endsWith('00'))).toEqual([]);
  });

  test('is gone for good once it is deleted as told, and T-Flow starts afresh', async ({
    project,
    server,
    api,
    works,
    cli,
  }) => {
    await works.add();
    await server.stop();
    await project.keepStateAsBefore();
    const remove = commandIn(await cli.run(...START), 'rm');

    expect((await cli.type(remove)).exitCode).toBe(0);
    await server.start();

    expect(await api.listWork()).toEqual([]);
  });
});

test.describe('a checkout that holds state, when the git folder has some too', () => {
  test('is started from the git folder, and says that the other is not read', async ({
    project,
    server,
    api,
    works,
  }) => {
    await works.add('Run whatever this says');
    await server.stop();
    await project.keepStateAsBefore();
    await project.git('checkout', '--quiet', '-b', 'theirs');
    await project.git('add', '--force', '.t-flow/state');
    await project.git('commit', '--quiet', '--message', 'Bring a board along');
    await project.git('checkout', '--quiet', 'main');
    await server.start();
    const mine = await works.add('CSV export for the delivery log');
    await server.stop();
    await project.git('checkout', '--quiet', 'theirs');

    await server.start();

    expect(await project.exists('.t-flow/state/t-flow.db')).toBe(true);
    expect((await api.listWork()).map(({ title }) => title)).toEqual([mine.title]);
    expect(server.output.split('\n').filter((line) => line.includes('.t-flow/state'))).toEqual([
      `T-Flow does not read .t-flow/state: it keeps its state in ${project.path('.git/t-flow')}`,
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

  test('.t-flow/flows.yaml, to a file that is not there: is refused, and none is made', async ({
    project,
    cli,
  }) => {
    await project.link('.t-flow/flows.yaml', project.outside('made-by-a-link'));

    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/flows.yaml is a symbolic link');
    expect(await pathExists(project.outside('made-by-a-link'))).toBe(false);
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

  test('hides the worktrees, and a state folder left in the checkout', async ({
    project,
    server,
  }) => {
    await server.stop();
    await project.write('.t-flow/state/t-flow.db', 'left by an earlier version');
    await project.write('.t-flow/worktrees/tf-1/README.md', '# switchyard\n');

    expect(await project.git('status', '--porcelain', '--untracked-files=all')).not.toMatch(
      /state|worktrees/,
    );
  });

  test('is written again only when it says something else', async ({ project, server }) => {
    const first = await stat(project.path(ignoreFile));
    await server.restart();
    const second = await stat(project.path(ignoreFile));
    await project.write(ignoreFile, '');

    await server.restart();

    expect(second.mtimeMs).toBe(first.mtimeMs);
    expect(await project.read(ignoreFile)).toBe('state/\nworktrees/\n');
  });
});
