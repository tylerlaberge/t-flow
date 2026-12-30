import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// Links in the places of a checkout where T-Flow would write, and what they lead to.

const TEXT = 'export EDITOR=vim\n';

const outside = async (world: TFlowWorld, name: string) =>
  (await world.repository()).project.outside(name);

Given(
  "{string} of the repository is a link to a file of the human's",
  async (world: TFlowWorld, place: string) => {
    const file = await outside(world, 'profile');
    await writeFile(file, TEXT);
    await (await world.repository()).project.link(place, file);
  },
);

Then('that file says what it said', async (world: TFlowWorld) => {
  expect(await readFile(await outside(world, 'profile'), 'utf8')).toBe(TEXT);
});

Given(
  "{string} of the repository is a link to a folder of the human's, which has the file {string}",
  async (world: TFlowWorld, place: string, file: string) => {
    const folder = await outside(world, 'theirs');
    await mkdir(folder);
    await writeFile(join(folder, file), 'Mine.\n');
    await (await world.repository()).project.link(place, folder);
  },
);

Then(
  'that folder has the file {string} and nothing else',
  async (world: TFlowWorld, file: string) => {
    const folder = await outside(world, 'theirs');
    expect(await readdir(folder)).toEqual([file]);
    expect(await readFile(join(folder, file), 'utf8')).toBe('Mine.\n');
  },
);
