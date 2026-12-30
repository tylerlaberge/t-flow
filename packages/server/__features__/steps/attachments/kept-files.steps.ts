import { existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { sep } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { KeptFiles } from './kept-files.js';

Given(
  'T-Flow keeps the file {string}, which says {string}',
  (world: TFlowWorld, name: string, text: string) => world.its(KeptFiles).keep(name, text),
);

When('an agent of {string} is to read it', (world: TFlowWorld, repository: string) =>
  world.its(KeptFiles).tell(repository),
);

When('the file is thrown away', (world: TFlowWorld) => world.its(KeptFiles).discard('switchyard'));

Then(
  'the agent is told a place in the folder of the agents of {string}, where it reads {string}',
  async (world: TFlowWorld, repository: string, text: string) => {
    const files = world.its(KeptFiles);
    const folder = await files.folderOf(repository);
    expect(files.toldPlace.startsWith(`${folder}${sep}`)).toBe(true);
    expect(await readFile(files.toldPlace, 'utf8')).toBe(text);
  },
);

Then(
  'the folder of the agents of {string} is empty',
  async (world: TFlowWorld, repository: string) => {
    expect(await readdir(await world.its(KeptFiles).folderOf(repository))).toEqual([]);
  },
);

/** One file by two names is one file to the disk: it has one number there. */
Then(
  'what the agent is told of is the very file that T-Flow keeps, and not a copy',
  async (world: TFlowWorld) => {
    const files = world.its(KeptFiles);
    const [kept, told] = await Promise.all([stat(await files.kept()), stat(files.toldPlace)]);
    expect([told.dev, told.ino]).toEqual([kept.dev, kept.ino]);
  },
);

Then("nobody but the developer's own account may read or write it", async (world: TFlowWorld) => {
  expect((await stat(world.its(KeptFiles).toldPlace)).mode & 0o777).toBe(0o600);
});

Then(
  'neither T-Flow nor the agents of {string} have it any more',
  async (world: TFlowWorld, repository: string) => {
    const files = world.its(KeptFiles);
    expect(existsSync(await files.kept())).toBe(false);
    expect(existsSync(files.toldPlace)).toBe(false);
    expect(await readdir(await files.folderOf(repository))).toEqual([]);
  },
);
