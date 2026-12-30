import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { LeftByAStranger } from './left-by-a-stranger.js';
import { OtherProgram } from './other-program.js';

// What a stranger may have put where T-Flow could take it for its own.

/** The work is "Record a demo", and waits at the first gate. The note is of a process that no machine has. */
Given(
  'a stranger left a board in {string} of the repository, with work, a file, a key and a note',
  async (world: TFlowWorld, folder: string) => {
    await world.its(LeftByAStranger).leaveIn(folder);
    const { left } = world.its(LeftByAStranger);
    expect(Object.keys(left).sort()).toEqual(LeftByAStranger.FILES);
  },
);

/** File by file, and byte for byte. */
Then(
  'all that the stranger left is as it was, and nothing else lies there',
  async (world: TFlowWorld) => {
    const { left } = world.its(LeftByAStranger);
    expect(await world.its(LeftByAStranger).now()).toEqual(left);
  },
);

Then(
  'all that the stranger left is as it was, and the mark of T-Flow lies there too',
  async (world: TFlowWorld) => {
    const { left } = world.its(LeftByAStranger);
    const { mark, ...others } = await world.its(LeftByAStranger).now();
    expect(others).toEqual(left);
    expect(Buffer.from(mark ?? '', 'base64').toString()).toMatch(/^[\w-]{43}\n$/);
  },
);

// A note of a server

Given(
  'another program is noted in {string} as the T-Flow that runs for this repository',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.repository();
    const note = await world.its(OtherProgram).start(project.directory);
    await project.write(`${folder}/server.json`, note);
    expect(world.its(OtherProgram).isRunning).toBe(true);
  },
);

Then('that program was asked nothing, and still runs', async (world: TFlowWorld) => {
  expect(world.its(OtherProgram).isRunning).toBe(true);
  expect(await world.its(OtherProgram).wasAskedFor()).toEqual([]);
});
