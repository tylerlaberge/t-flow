import { basename } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SLOW } from './real-agent.js';

// The checks that real agents run. Each is called as the folder of the worktree in which its agent runs it.

const checksOf = async (world: TFlowWorld) => (await world.tFlow()).project.slowChecks;

/** The only check that runs, once there is one. */
async function theOneThatRuns(world: TFlowWorld): Promise<string> {
  const checks = await checksOf(world);
  await expect.poll(() => checks.running(), SLOW).toHaveLength(1);
  const [check] = checks.running();
  if (check === undefined) throw new Error('The check that ran has ended by itself.');
  return check;
}

async function noneCounted(world: TFlowWorld): Promise<void> {
  const { api } = await world.tFlow();
  const heavy = async () => (await api.project()).heavy;
  await expect.poll(heavy, SLOW).toMatchObject({ running: 0, waiting: 0 });
}

Given(
  'the check of one of them runs, while that of the other waits for its turn',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const heavy = async () => (await api.project()).heavy;
    await expect.poll(heavy, SLOW).toEqual({ limit: 1, running: 1, waiting: 1 });
    await theOneThatRuns(world);
  },
);

When(
  'that check ends, and then that of the other, as soon as it runs',
  async (world: TFlowWorld) => {
    const checks = await checksOf(world);
    checks.end(await theOneThatRuns(world));
    await expect.poll(() => checks.started(), SLOW).toHaveLength(2);
    checks.end(await theOneThatRuns(world));
  },
);

Then('the check of each of them ran once', async (world: TFlowWorld) => {
  const { api, project } = await world.tFlow();
  const folders = (await api.listWork()).map((work) => basename(work.worktree ?? ''));
  expect(project.slowChecks.started().toSorted()).toEqual(folders.toSorted());
});

/** Claude tells it once it has answered, so by then the agent has made its call and waits for what comes of it. */
Given(
  'the check of that agent runs, and Claude has told how full the context of the agent is',
  async (world: TFlowWorld) => {
    await theOneThatRuns(world);
    await expect.poll(async () => (await world.workNow()).context, SLOW).not.toBeNull();
  },
);

Given('its check ended/ends and is counted no more', async (world: TFlowWorld) => {
  const checks = await checksOf(world);
  checks.end(await theOneThatRuns(world));
  await noneCounted(world);
});

Then(
  'the work {string} comes to the gate {string}',
  async (world: TFlowWorld, title: string, gate: string) => {
    const { api } = await world.tFlow();
    const now = async () => {
      const { state, step } = await api.work(world.work.called(title));
      return { state, step };
    };
    await expect.poll(now, SLOW).toEqual({ state: 'waiting', step: gate });
  },
);
