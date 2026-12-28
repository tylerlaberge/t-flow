import { rm } from 'node:fs/promises';
import { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import type { TempProject } from '../../testers/project/temp-project.js';

// T-Flow reads a few things with git before it asks whether you trust a repository: its name, its
// branch, and the settings in its last commit. git does what the repository's own config tells it,
// and some of that runs a program. A clone brings no config. A folder that somebody hands you with
// its `.git` in it does. So nothing that git is asked before your answer may run any of it.

test.use({ trusted: false });

/** Each way in which a config has git run a program, and the file that program leaves. */
const TRAPS = {
  'core.sshCommand': 'ran-ssh',
  'core.fsmonitor': 'ran-fsmonitor',
  'core.pager': 'ran-pager',
  'core.askPass': 'ran-askpass',
  'credential.helper': 'ran-credential-helper',
  'diff.external': 'ran-external-diff',
  'filter.trap.smudge': 'ran-smudge',
  'filter.trap.clean': 'ran-clean',
};

/**
 * Sets every trap. And makes the settings of the last commit a file that git does not have and would
 * fetch as soon as it is asked for it, as it does in a partial clone.
 */
async function setTraps(project: TempProject): Promise<void> {
  await project.write('.claude/settings.json', '{ "hooks": {} }\n');
  await project.write('.gitattributes', '* filter=trap diff=trap\n');
  await project.git('add', '.claude/settings.json', '.gitattributes');
  await project.git('commit', '--quiet', '--message', 'Bring settings');
  const blob = await project.git('rev-parse', 'HEAD:.claude/settings.json');
  for (const [name, mark] of Object.entries(TRAPS)) {
    await project.git('config', name, `touch '${project.outside(mark)}'; false`);
  }
  await project.git('config', 'core.repositoryFormatVersion', '1');
  await project.git('config', 'remote.origin.promisor', 'true');
  await project.git('config', 'extensions.partialClone', 'origin');
  await rm(project.path('.git/objects', blob.slice(0, 2), blob.slice(2)), { force: true });
}

/** The traps that were sprung. */
async function sprung(project: TempProject): Promise<string[]> {
  const names = Object.entries(TRAPS);
  const there = await Promise.all(names.map(([, mark]) => project.exists(`../${mark}`)));
  return names.filter((_, place) => there[place]).map(([name]) => name);
}

test.describe('a repository whose git config runs programs, before you trust it', () => {
  test('has none of them run: not at the start, and not when the app is opened', async ({
    project,
    idleServer,
  }) => {
    await setTraps(project);

    await idleServer.start();

    expect(await sprung(project)).toEqual([]);
    expect(idleServer.output).toContain('This repository is not trusted yet');
  });

  test('is told apart by what could not be read, and asks as any other does', async ({
    project,
    api,
  }) => {
    expect((await api.project()).trust.isGiven).toBe(false);
    await setTraps(project);

    const { trust } = await api.project();

    expect(trust.isGiven).toBe(false);
    expect(await sprung(project)).toEqual([]);
  });

  test('has none run by status and settings either', async ({ project, cli }) => {
    await setTraps(project);

    await cli.run('status');
    await cli.run('settings');

    expect(await sprung(project)).toEqual([]);
  });
});

test.describe('a partial clone of your own, which has git fetch what it lacks', () => {
  test('gets worktrees as before once it is trusted: git may fetch for those', async ({
    project,
    api,
  }) => {
    const remote = project.outside('remote.git');
    await project.git('clone', '--quiet', '--bare', project.directory, remote);
    await project.git('-C', remote, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
    const file = await project.git('rev-parse', 'HEAD:README.md');
    await project.git('config', 'core.repositoryFormatVersion', '1');
    await project.git('config', 'remote.origin.url', remote);
    await project.git('config', 'remote.origin.promisor', 'true');
    await project.git('config', 'extensions.partialClone', 'origin');
    await rm(project.path('.git/objects', file.slice(0, 2), file.slice(2)));

    await api.trust();
    const work = await api.addWork({ description: 'Bump Node to 22' });

    expect(work.state).toBe('working');
    expect(await project.gitIn(work, 'status', '--porcelain')).toBe('');
  });
});

test.describe('with Claude Code, which T-Flow starts there to ask who is signed in', () => {
  test('none is run either', async ({ project, idleServer }) => {
    await setTraps(project);
    await project.write('.t-flow/settings.yaml', 'agents:\n  runtime: claude\n');

    // Claude Code itself is started here, signed in to nothing, before the server listens.
    await idleServer.start();
    const { models } = await new ApiClient(idleServer).models();

    expect(models.length).toBeGreaterThan(0);
    expect(await sprung(project)).toEqual([]);
  });
});
