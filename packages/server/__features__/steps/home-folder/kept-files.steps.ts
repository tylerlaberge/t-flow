import { readdir, readFile, stat, symlink, writeFile } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { HomeByItself } from './kept-files.js';

// The files that T-Flow keeps for the human in a home folder, and how it knows of those that are there.

const modeOf = async (path: string) => ((await stat(path)).mode & 0o777).toString(8);

Given('a home folder that is empty', async (world: TFlowWorld) => {
  const { path } = await world.its(HomeByItself).folder();
  expect(await readdir(path)).toEqual([]);
});

When('T-Flow keeps {string} there as the flows file', async (world: TFlowWorld, text: string) => {
  const home = await world.its(HomeByItself).folder();
  await home.keep('flows.yaml', Buffer.from(text));
});

Then(
  'the flows file there says {string}, and has the mode 600',
  async (world: TFlowWorld, text: string) => {
    const { flowsFile } = await world.its(HomeByItself).folder();
    expect(await readFile(flowsFile, 'utf8')).toBe(text);
    expect(await modeOf(flowsFile)).toBe('600');
  },
);

Then('the flows file is all that is there', async (world: TFlowWorld) => {
  const { path } = await world.its(HomeByItself).folder();
  expect(await readdir(path)).toEqual(['flows.yaml']);
});

// Whether there is one

Given('the flows file there is a link that leads nowhere', async (world: TFlowWorld) => {
  const { flowsFile } = await world.its(HomeByItself).folder();
  await symlink('/nowhere/at/all', flowsFile);
});

Then('T-Flow finds no flows file there', async (world: TFlowWorld) => {
  expect(await (await world.its(HomeByItself).folder()).has('flows.yaml')).toBe(false);
});

Then('T-Flow finds a flows file there', async (world: TFlowWorld) => {
  expect(await (await world.its(HomeByItself).folder()).has('flows.yaml')).toBe(true);
});

/** What gives T-Flow the right to look into the folder again. */
class Shut {
  open: () => Promise<void> = () => {
    throw new Error('No step before this one shut the home folder.');
  };
}

Given(
  'a home folder with a flows file and no settings file, which T-Flow may not look into',
  async (world: TFlowWorld) => {
    const { flowsFile } = await world.its(HomeByItself).folder();
    await writeFile(flowsFile, 'flows: {}\n');
    world.its(Shut).open = await world.its(HomeByItself).shut();
  },
);

Then(
  'T-Flow cannot say whether there is a flows file, and fails with {string}',
  async (world: TFlowWorld, code: string) => {
    const home = await world.its(HomeByItself).folder();
    await expect(home.has('flows.yaml')).rejects.toMatchObject({ code });
  },
);

Then(
  'once it may look into it, it finds a flows file and no settings file',
  async (world: TFlowWorld) => {
    const home = await world.its(HomeByItself).folder();
    await world.its(Shut).open();
    expect(await home.has('flows.yaml')).toBe(true);
    expect(await home.has('settings.yaml')).toBe(false);
  },
);

// While another T-Flow is at work in it

/** What ends the others that make files and delete them. */
class Others {
  end: () => Promise<void> = () => {
    throw new Error('No step before this one has others at work in the home folder.');
  };
}

Given(
  'a home folder in which {int} others make files and delete them, without a pause',
  async (world: TFlowWorld, others: number) => {
    world.its(Others).end = await world.its(HomeByItself).comeAndGo(others);
  },
);

When('T-Flow makes it ready {int} times', async (world: TFlowWorld, times: number) => {
  const byItself = world.its(HomeByItself);
  const home = await byItself.folder();
  for (let nth = 0; nth < times; nth += 1) {
    await home.prepare().catch((failure: unknown) => byItself.failures.push(failure));
  }
});

Then('none of that failed, and the home folder has the mode 700', async (world: TFlowWorld) => {
  await world.its(Others).end();
  const byItself = world.its(HomeByItself);
  expect(byItself.failures).toEqual([]);
  expect(await modeOf((await byItself.folder()).path)).toBe('700');
});
