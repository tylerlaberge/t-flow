import { mkdir, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { dirname, sep } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { TFlowHome } from '@t-flow/testing/project/t-flow-home';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { pathExists } from '@t-flow/testing/project/temp-project';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Commands } from '../starting/commands.js';
import { filledIn } from '../starting/filled-in.js';

// Where the home folder is, and which places T-Flow refuses for it. A folder is written as the scenario has
// it, with `{home}`, `{repository}` and `{beside}` for those that are made anew each time.

/** The home folder as the environment names it, where an empty T_FLOW_HOME counts as none. */
function homeOf(project: TempProject): TFlowHome {
  return new TFlowHome(project.environment.T_FLOW_HOME || project.outside('home/.t-flow'));
}

Given('T_FLOW_HOME is not set', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  project.tFlowHomeIs(null);
  expect(project.environment).not.toHaveProperty('T_FLOW_HOME');
});

/** The usual folder is deleted first, since every scenario begins with one. */
Given('T_FLOW_HOME is {string}', async (world: TFlowWorld, path: string) => {
  const { project } = await world.repository();
  await project.home.delete();
  project.tFlowHomeIs(await filledIn(world, path));
});

Given(
  'the home folder has settings by which {int} agents may run at once',
  async (world: TFlowWorld, limit: number) => {
    const { project } = await world.repository();
    await homeOf(project).write('settings.yaml', `agents:\n  runtime: puppet\n  limit: ${limit}\n`);
  },
);

Given('{string} is a link to {string}', async (world: TFlowWorld, link: string, to: string) => {
  await symlink(await filledIn(world, to), await filledIn(world, link));
});

Given(
  'the repository has another worktree, in {string}',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.repository();
    const beside = await project.checkOutBeside('beside');
    expect(beside.directory).toBe(await filledIn(world, folder));
  },
);

/** The repository, in the folder that it was moved into. */
class Moved {
  repository: TempProject | null = null;
}

Given(
  'the repository was moved into the folder {string}',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.repository();
    const moved = await project.moveTo('code/switchyard');
    expect(dirname(moved.directory)).toBe(await filledIn(world, folder));
    world.its(Moved).repository = moved;
  },
);

When(
  'the human types {string} in the repository that was moved',
  async (world: TFlowWorld, line: string) => {
    const { repository } = world.its(Moved);
    if (repository === null) throw new Error('No step before this one moved the repository.');
    await world.its(Commands).type(line, repository);
  },
);

Given(
  'there is a file {string}, which says {string}',
  async (world: TFlowWorld, file: string, text: string) => {
    const path = await filledIn(world, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  },
);

Then(
  'the file {string} still says {string}',
  async (world: TFlowWorld, file: string, text: string) => {
    expect(await readFile(await filledIn(world, file), 'utf8')).toBe(text);
  },
);

/** It says nothing there of what is wrong with the file. */
Then('T-Flow says that the flows are in {string}', async (world: TFlowWorld, file: string) => {
  const { api } = await world.tFlow();
  expect((await api.flows()).file).toBe(await filledIn(world, file));
});

Then('there is no ".t-flow" in the home of the human', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(await pathExists(project.outside('home'))).toBe(true);
  expect(await pathExists(project.outside('home/.t-flow'))).toBe(false);
});

/** Not so much as an empty folder. The folder of git itself is left out. */
Then(
  'there is nothing in the folder of the repository but what git has of it',
  async (world: TFlowWorld) => {
    const { project } = await world.repository();
    const files = (await project.git('ls-files')).split('\n');
    const folders = files.flatMap((file) => {
      const parts = file.split('/').slice(0, -1);
      return parts.map((_, depth) => parts.slice(0, depth + 1).join('/'));
    });
    const found = (await readdir(project.directory, { recursive: true })).filter(
      (name) => name.split(sep)[0] !== '.git',
    );
    expect(found.sort()).toEqual([...new Set([...files, ...folders])].sort());
  },
);
