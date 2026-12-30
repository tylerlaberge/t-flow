import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { Commands } from './commands.js';
import { Hanging } from './hanging.js';

// A T-Flow that has its lock and answers nobody, and what a command says of it.

Given('a T-Flow that hangs', (world: TFlowWorld) => world.its(Hanging).start('itself'));

Given('a T-Flow that hangs, whose note names the process of another program', (world: TFlowWorld) =>
  world.its(Hanging).start('another program'),
);

Then('the command prints this of it, and nothing else:', (world: TFlowWorld, words: DocString) => {
  const { stdout, stderr } = world.its(Commands).last;
  const printed = world.its(Hanging).filledIn(`${words}\n`);
  expect({ stdout, stderr }).toEqual({ stdout: printed, stderr: '' });
});

Then(
  'the command complains with this of it, and prints nothing else:',
  (world: TFlowWorld, words: DocString) => {
    const { stdout, stderr } = world.its(Commands).last;
    const complaint = world.its(Hanging).filledIn(`${words}\n`);
    expect({ stdout, stderr }).toEqual({ stdout: '', stderr: complaint });
  },
);

Then('the T-Flow that hung has ended', async (world: TFlowWorld) => {
  await expect.poll(() => world.its(Hanging).isRunning).toBe(false);
});

Then('both that program and the T-Flow that hangs still run', (world: TFlowWorld) => {
  const { isRunning, isOtherRunning } = world.its(Hanging);
  expect({ isRunning, isOtherRunning }).toEqual({ isRunning: true, isOtherRunning: true });
});
