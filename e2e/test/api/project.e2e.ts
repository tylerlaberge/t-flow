import type { StartupCheck } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// One server serves one repository. The project is what the app's frame shows of it: its name,
// how many agents run, how much waits on the human, and the checks made at start-up.

const check = (checks: StartupCheck[], id: StartupCheck['id']) =>
  checks.find((candidate) => candidate.id === id);

test.describe('the project', () => {
  test('is named for the repository’s GitHub remote', async ({ api, project }) => {
    const answered = await api.project();

    expect(answered).toMatchObject({
      repository: 'quietloop/switchyard',
      directory: project.directory,
      flowsFile: '.t-flow/flows.yaml',
      version: '1000',
    });
  });

  test('is named for its folder when it has no remote', async ({ api, project, server }) => {
    await project.git('remote', 'remove', 'origin');
    await server.restart();

    expect((await api.project()).repository).toBe('switchyard');
  });

  test('says when its server started, which is later after each restart', async ({
    api,
    server,
  }) => {
    const { startedAt } = await api.project();
    expect((await api.project()).startedAt).toBe(startedAt);

    await server.restart();

    expect(Date.parse((await api.project()).startedAt)).toBeGreaterThan(Date.parse(startedAt));
  });

  test('counts the agents that run, against the limit of the settings', async ({ api, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    expect((await api.project()).agents).toEqual({ limit: 4, running: 2, queued: 0 });
  });

  test('counts what waits on the human: gates, questions, failures', async ({
    api,
    works,
    agents,
  }) => {
    await works.addAt('Approve the plan');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asks('Stream it, or build it in memory?', ['Stream', 'In memory']);
    const failing = await works.add('Bump Node to 22');
    await agents.of(failing).fails('API error 529: overloaded.');
    await works.add('Endpoint settings: validate the URL');

    expect((await api.project()).needsYou).toBe(3);
  });

  test('with no work, has nothing running and nothing waiting', async ({ api }) => {
    expect(await api.project()).toMatchObject({
      agents: { limit: 4, running: 0, queued: 0 },
      needsYou: 0,
      usageToday: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
    });
  });
});

test.describe('the checks at start-up', () => {
  test('say that agents can run, that GitHub is signed in, that worktrees work, and the limit', async ({
    api,
  }) => {
    const { checks } = await api.project();

    expect(checks.map((made) => made.id)).toEqual(['agent', 'github', 'git', 'limit']);
    expect(checks.every((made) => made.ok)).toBe(true);
    expect(check(checks, 'agent')?.text).toBe('puppet agents, driven by tests');
    expect(check(checks, 'github')?.text).toBe('gh signed in');
    expect(check(checks, 'git')?.text).toBe('git worktrees ready');
    expect(check(checks, 'limit')?.text).toBe('up to 4 agents at once');
  });
});

test.describe('the checks, with GitHub signed out', () => {
  test.use({ github: 'signed-out' });

  test('say how to sign in, and T-Flow starts all the same', async ({ api }) => {
    const { checks } = await api.project();

    expect(check(checks, 'github')).toEqual({
      id: 'github',
      ok: false,
      text: 'gh is not signed in: run gh auth login',
    });
  });
});

test.describe('the checks, with the GitHub CLI missing', () => {
  test.use({ github: 'not-installed' });

  test('say that issues cannot be read, and T-Flow starts all the same', async ({ api }) => {
    const { checks } = await api.project();

    expect(check(checks, 'github')).toEqual({
      id: 'github',
      ok: false,
      text: 'gh not found: work can be described, but not taken from an issue',
    });
  });
});

test.describe('the settings', () => {
  test.use({ agentLimit: 7 });

  test('set how many agents may run at once', async ({ api }) => {
    const { agents, checks } = await api.project();

    expect(agents.limit).toBe(7);
    expect(check(checks, 'limit')?.text).toBe('up to 7 agents at once');
  });
});

test.describe('a repository with no settings file', () => {
  test('runs up to 4 agents, with Claude', async ({ project, cli }) => {
    await project.delete('.t-flow/settings.yaml');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(0);
    expect(settings.stdout).toContain('agents.runtime: claude');
    expect(settings.stdout).toContain('agents.limit: 4');
  });

  test('a settings file that is not valid is refused, and the problem is named', async ({
    project,
    cli,
  }) => {
    await project.write('.t-flow/settings.yaml', 'agents:\n  limit: none\n');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(1);
    expect(settings.stderr).toContain('.t-flow/settings.yaml');
    expect(settings.stderr).toContain('agents.limit');
  });
});

test.describe('what an agent may do without asking', () => {
  test('is left to Claude Code’s auto mode when the settings do not say', async ({
    project,
    cli,
  }) => {
    await project.delete('.t-flow/settings.yaml');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(0);
    expect(settings.stdout).toContain('agents.permissions: auto');
  });

  test('can be set to auto by name', async ({ project, cli }) => {
    await project.write('.t-flow/settings.yaml', 'agents:\n  permissions: auto\n');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(0);
    expect(settings.stdout).toContain('agents.permissions: auto');
  });

  test('any other word is refused, and the four settings there are get named', async ({
    project,
    cli,
  }) => {
    await project.write('.t-flow/settings.yaml', 'agents:\n  permissions: everything\n');

    const settings = await cli.run('settings');

    expect(settings.exitCode).toBe(1);
    expect(settings.stderr).toContain('agents.permissions');
    expect(settings.stderr).toContain('auto, accept-edits, ask or bypass');
  });
});
