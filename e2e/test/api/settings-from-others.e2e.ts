import { expect, test } from '../../testers/fixtures.js';
import type { AgentPermissions } from '../../testers/project/temp-project.js';

// Two settings would hand the machine to whoever wrote them: agents that run with no permission
// checks, and the puppet agents of T-Flow's own tests, which run any command they are sent. The
// settings file is yours, in `~/.t-flow`, and no repository brings it. But an agent that runs as you
// can write there, and `bypass` in it holds for every repository you open. So the file may ask for
// either, and cannot put it in force. Whoever starts T-Flow can, one start at a time.

/** A start on any free port, as typed. */
const START = ['start', '--port', '0', '--no-open'];

test.describe('settings that say bypass, and a start that does not', () => {
  test.use({ agentPermissions: 'bypass' });

  test('is refused: it says what bypass does, who may have asked, and what to type to mean it', async ({
    cli,
  }) => {
    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/settings.yaml sets agents.permissions to bypass');
    expect(start.stderr).toContain('with no permission checks');
    expect(start.stderr).toContain('in every repository');
    expect(start.stderr).toContain('an agent may have written it');
    expect(start.stderr).not.toContain('comes with the repository');
    expect(start.stderr).toContain('t-flow start --allow-bypass');
    expect(start.stdout).not.toContain('listening');
  });

  test.describe('in a repository T-Flow has never run in', () => {
    test.use({ flows: null });

    test('starts no server, and writes nothing', async ({ cli, project }) => {
      await cli.run(...START);

      expect((await cli.run('status')).stdout).toContain('T-Flow is not running here.');
      expect(await project.git('status', '--porcelain', '--untracked-files=all')).toBe('');
      expect(await project.exists('.git/t-flow')).toBe(false);
      expect(Object.keys(await project.home.modes())).toEqual(['.', 'settings.yaml']);
    });
  });
});

test.describe('settings that say bypass, started with --allow-bypass', () => {
  test.use({ agentPermissions: 'bypass', allowBypass: true });

  test('start, and say that agents run with no permission checks', async ({ server }) => {
    expect(server.output).toContain('Agents run with no permission checks');
    expect(server.output).toContain(`T-Flow is listening at ${server.url}`);
  });

  test('are in force, and the project says so', async ({ api }) => {
    expect((await api.project()).permissions).toBe('bypass');
  });

  test('are refused by the next start that leaves the flag out: it holds for one start', async ({
    server,
    cli,
  }) => {
    await server.stop();

    const next = await cli.run(...START);

    expect(next.exitCode).toBe(1);
    expect(next.stderr).toContain('t-flow start --allow-bypass');
  });
});

test.describe('--allow-bypass, with settings that do not say bypass', () => {
  const others: AgentPermissions[] = ['auto', 'accept-edits', 'ask'];

  for (const permissions of others) {
    test.describe(`but ${permissions}`, () => {
      test.use({ agentPermissions: permissions, allowBypass: true });

      test('changes nothing, and says nothing', async ({ server, api }) => {
        expect(server.output.trim().split('\n')).toEqual([
          'This repository is not trusted yet: the app asks you before any agent runs in it.',
          `T-Flow is listening at ${server.url}`,
          `Open it at ${server.urlWithKey}`,
        ]);
        expect((await api.project()).permissions).toBe(permissions);
      });
    });
  }
});

test.describe('what agents may do without asking', () => {
  test('is auto in the project when the settings do not say', async ({ project, server, api }) => {
    await project.writeSettings('agents:\n  runtime: puppet\n');
    await server.restart();

    expect((await api.project()).permissions).toBe('auto');
  });

  test('is printed by t-flow settings, with the flag that bypass needs', async ({
    project,
    cli,
  }) => {
    await project.writeSettings('agents:\n  permissions: bypass\n');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(0);
    expect(settings.stdout).toContain(
      'agents.permissions: bypass, in force only when started with --allow-bypass',
    );
  });
});

test.describe('settings that name puppets for agents', () => {
  test.use({ puppetsLetIn: false });

  test('are refused outside of T-Flow’s own tests', async ({ cli }) => {
    const start = await cli.run(...START);

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/settings.yaml sets agents.runtime to puppet');
    expect(start.stderr).toContain("for T-Flow's own tests");
    expect(start.stdout).not.toContain('listening');
  });

  test('are refused with --allow-bypass too: that word is for bypass alone', async ({ cli }) => {
    const start = await cli.run(...START, '--allow-bypass');

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain('.t-flow/settings.yaml sets agents.runtime to puppet');
  });
});

test.describe('settings that name Claude for agents', () => {
  test('leave no way to a puppet, even where the environment lets puppets in', async ({
    project,
    server,
    api,
  }) => {
    await project.writeSettings('agents:\n  runtime: claude\n');
    await server.restart();

    const nowhere = { status: 404, code: 'not_found' };
    await expect(api.post('/puppet/plan', { usage: null })).rejects.toMatchObject(nowhere);
    await expect(
      api.post('/puppet/agents/any-work/acts', { act: 'shell', command: 'true' }),
    ).rejects.toMatchObject(nowhere);
  });
});
