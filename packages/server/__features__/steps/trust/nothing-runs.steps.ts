import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { pathExists } from '@t-flow/testing/project/temp-project';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { GitPrograms, lacks } from './git-programs.js';
import { Question } from './question.js';

// What would run a program of the repository's before the human trusts it, and that nothing does.

const HOOK = '/usr/bin/touch';

const marks = async (world: TFlowWorld) => {
  const { project } = await world.repository();
  return { hook: project.outside('hook-ran'), mcp: project.outside('mcp-ran') };
};

Given(
  'the repository brings a hook and an MCP server, each of which leaves a file behind when it runs',
  async (world: TFlowWorld) => {
    const { project } = await world.repository();
    const { hook, mcp } = await marks(world);
    const hooks = {
      SessionStart: [{ hooks: [{ type: 'command', command: `${HOOK} ${hook}` }] }],
    };
    const mcpServers = { mark: { command: HOOK, args: [mcp] } };
    await project.write('.claude/settings.json', JSON.stringify({ hooks }));
    await project.write('.mcp.json', JSON.stringify({ mcpServers }));
    await project.git('add', '.claude', '.mcp.json');
    await project.git('commit', '--quiet', '--message', 'Leave marks');
  },
);

/** The home folder of whoever is signed in is the one that the scenario made, and nobody is signed in there. */
Given(
  'the settings have Claude Code run as agents, which is signed in to nothing here',
  async (world: TFlowWorld) => {
    const { project } = await world.repository();
    await project.writeSettings('agents:\n  runtime: claude\n');
    expect(project.environment.HOME).toBe(project.outside('home'));
    expect(project.environment.ANTHROPIC_API_KEY).toBeUndefined();
  },
);

/** Claude Code has said so itself: it was started for that, and for the models that there are. */
Then('T-Flow says that Claude is not signed in', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.models()).models.length).toBeGreaterThan(0);
  expect((await api.project()).checks.find((check) => check.id === 'agent')).toEqual({
    id: 'agent',
    ok: false,
    text: 'Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY',
  });
});

Then('they are told of that hook and of that MCP server', async (world: TFlowWorld) => {
  const { hook, mcp } = await marks(world);
  expect(world.its(Question).brings).toMatchObject({
    hooks: [{ file: '.claude/settings.json', event: 'SessionStart', runs: `${HOOK} ${hook}` }],
    mcpServers: [{ file: '.mcp.json', name: 'mark', runs: `${HOOK} ${mcp}` }],
  });
});

Then('neither has run', async (world: TFlowWorld) => {
  const { hook, mcp } = await marks(world);
  expect({ hook: await pathExists(hook), mcp: await pathExists(mcp) }).toEqual({
    hook: false,
    mcp: false,
  });
});

// What the config of the repository has git run

/** It is seen before that git, as the human runs it here, would run the first two of them. */
Given(
  'the config of the repository has git run all of these programs, and git lacks that file',
  async (world: TFlowWorld) => {
    const programs = world.its(GitPrograms);
    await programs.areSet();
    expect(await programs.areSeenToRun()).toEqual(
      expect.arrayContaining(['core.sshCommand', 'core.fsmonitor']),
    );
  },
);

Given('T-Flow runs, and quietloop\\/switchyard is not trusted', async (world: TFlowWorld) => {
  const { api, project } = await world.tFlow();
  expect((await api.in(project.id).project()).trust.isGiven).toBe(false);
});

Then('none of these programs has run', async (world: TFlowWorld) => {
  expect(await world.its(GitPrograms).thatRan()).toEqual([]);
});

// What git may fetch once the repository is trusted

Given(
  'a partial clone, whose git lacks {string} of the last commit and can fetch it',
  async (world: TFlowWorld, file: string) => {
    const { project } = await world.repository();
    const remote = project.outside('remote.git');
    await project.git('clone', '--quiet', '--bare', project.directory, remote);
    await project.git('-C', remote, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
    await project.git('config', 'remote.origin.url', remote);
    await lacks(project, file);
  },
);

Then(
  'the worktree of the work has every file of the last commit, just as it is there',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    const work = await world.workNow();
    const committed = (await project.git('ls-tree', '-r', '--name-only', 'HEAD')).split('\n');
    const checkedOut = (await project.gitIn(work, 'ls-files')).split('\n');
    expect(checkedOut).toEqual(committed);
    expect(await project.gitIn(work, 'status', '--porcelain')).toBe('');
  },
);
