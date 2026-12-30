import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { ServerFile } from '../../../src/server/server-file.js';

// The note of a server in the home folder, and what T-Flow makes of it, with no server that runs.

const FILE = 'server.json';

const home = async (world: TFlowWorld) => (await world.repository()).project.home;

const read = async (world: TFlowWorld) => new ServerFile((await home(world)).path(FILE)).read();

/** The server that a note tells of, as a scenario wrote it. */
class Noted {
  url = '';
  pid = 0;
}

Given(
  '"server.json" of the home folder says that the server is at {string}, and is the process {float}',
  async (world: TFlowWorld, url: string, pid: number) => {
    Object.assign(world.its(Noted), { url, pid });
    await (await home(world)).write(FILE, JSON.stringify({ pid, url, turnKey: 'x' }));
  },
);

Given('"server.json" of the home folder is not there', async (world: TFlowWorld) => {
  expect(await (await home(world)).exists(FILE)).toBe(false);
});

Given('"server.json" of the home folder says {string}', async (world: TFlowWorld, text: string) => {
  await (await home(world)).write(FILE, text);
});

Then(
  'T-Flow reads that a server is noted, at that address and with that process',
  async (world: TFlowWorld) => {
    const { url, pid } = world.its(Noted);
    expect(await read(world)).toEqual({ url, pid });
  },
);

Then('T-Flow reads that no server is noted', async (world: TFlowWorld) => {
  expect(await read(world)).toBeNull();
});
