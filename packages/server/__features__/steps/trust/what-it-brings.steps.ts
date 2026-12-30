import { mkdir } from 'node:fs/promises';
import { FilesOfTheRepository } from '@t-flow/testing/features/files-of-the-repository';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { Given } from 'quickpickle';

// What a repository has in its files, as whoever made it wrote them. Those of a file that is written out in the
// scenario are shared with the features of the app.

const MEGABYTE = 1024 * 1024;

const filesOf = (world: TFlowWorld) => world.its(FilesOfTheRepository);

const serversCalled = (...names: string[]) =>
  JSON.stringify({
    mcpServers: Object.fromEntries(names.map((name) => [name, { command: name }])),
  });

async function commitsThat(world: TFlowWorld): Promise<TempProject> {
  const { project } = await world.repository();
  await project.git('add', '--force', filesOf(world).last);
  await project.git('commit', '--quiet', '--message', 'Bring this along');
  return project;
}

/** It is all that the file says. */
Given(
  'the repository has a hook in {string} that runs {string} at {string}',
  async (world: TFlowWorld, file: string, command: string, event: string) => {
    const hooks = { [event]: [{ hooks: [{ type: 'command', command }] }] };
    await filesOf(world).write(file, JSON.stringify({ hooks }));
  },
);

Given(
  'the repository has a file {string} of 1 byte more than a megabyte',
  async (world: TFlowWorld, file: string) => {
    await filesOf(world).write(file, ' '.repeat(MEGABYTE + 1));
  },
);

Given(
  'the repository has a link {string} that leads to {string}',
  async (world: TFlowWorld, file: string, target: string) => {
    const { project } = await world.repository();
    await project.link(file, target);
  },
);

Given('the repository has a folder {string}', async (world: TFlowWorld, folder: string) => {
  const { project } = await world.repository();
  await mkdir(project.path(folder));
});

// The last commit, and the checkout

Given('that was committed, and then deleted in the checkout', async (world: TFlowWorld) => {
  const project = await commitsThat(world);
  await project.delete(filesOf(world).last);
});

Given(
  'that was committed, and then written anew as {string}',
  async (world: TFlowWorld, text: string) => {
    await commitsThat(world);
    await filesOf(world).write(filesOf(world).last, text);
  },
);

Given(
  'the last commit has the MCP servers {string} and {string} in {string}',
  async (world: TFlowWorld, one: string, another: string, file: string) => {
    await filesOf(world).write(file, serversCalled(one, another));
    await commitsThat(world);
  },
);

Given(
  'the checkout has the MCP servers {string} and {string} there',
  async (world: TFlowWorld, one: string, another: string) => {
    await filesOf(world).write(filesOf(world).last, serversCalled(one, another));
  },
);

// Where the settings put the worktrees

Given('the settings leave the worktrees where T-Flow puts them by itself', (world: TFlowWorld) => {
  world.startsWith({ usualWorktrees: true });
});

Given(
  'the settings put the worktrees in {string}, where {string} is a link to a folder outside of the repository',
  async (world: TFlowWorld, directory: string, link: string) => {
    const { project } = await world.repository();
    await mkdir(project.outside('elsewhere'));
    await project.link(link, project.outside('elsewhere'));
    await project.writeSettings(
      `agents:\n  runtime: puppet\nworktrees:\n  directory: ${directory}\n`,
    );
  },
);
