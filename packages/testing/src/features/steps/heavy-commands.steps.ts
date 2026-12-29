import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// Commands of which only so many run at once. The one that agents run here is `check`: "check all unit" is the
// check "unit", which runs until a step ends it.

/** On a busy machine a program takes its time to start. */
const PATIENT = { timeout: 10_000 };

Given(
  'only {int} command(s) that begin(s) with {string} may run at once',
  (world: TFlowWorld, limit: number, command: string) => {
    world.startsWith({ heavy: { limit, commands: [command] } });
  },
);

Given(
  'only {int} command(s) that begin(s) with {string} or {string} may run at once',
  (world: TFlowWorld, limit: number, ...commands: string[]) => {
    world.startsWith({ heavy: { limit, commands } });
  },
);

/** Whether it may run, or has to wait, is for the steps after it to say. */
Given(
  'the agent of {string} started/starts {string}',
  async (world: TFlowWorld, title: string, command: string) => {
    const { agents } = await world.tFlow();
    await agents.of({ id: world.work.called(title) }).shell(command);
  },
);

/** It runs by now, and goes on until a step ends it. */
Given(
  'the agent of {string} is running {string}',
  async (world: TFlowWorld, title: string, command: string) => {
    const { api, agents } = await world.tFlow();
    const id = world.work.called(title);
    await agents.of({ id }).shell(command);
    const heavy = async () => (await api.work(id)).heavy;
    await expect.poll(heavy, PATIENT).toContainEqual({ command, state: 'running' });
  },
);

/** T-Flow has it wait for its turn. */
Given(
  'the agent of {string} waits to run {string}',
  async (world: TFlowWorld, title: string, command: string) => {
    const { api, agents } = await world.tFlow();
    const id = world.work.called(title);
    await agents.of({ id }).shell(command);
    const heavy = async () => (await api.work(id)).heavy;
    await expect.poll(heavy, PATIENT).toContainEqual({ command, state: 'waiting' });
  },
);

/** As it does when all is well: with the exit code 0. */
Given('the check {string} ended/ends', async (world: TFlowWorld, label: string) => {
  const { project } = await world.tFlow();
  await expect.poll(() => project.slowChecks.running(), PATIENT).toContain(label);
  project.slowChecks.end(label);
});
