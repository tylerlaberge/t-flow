import { type DataTable, Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// What an agent asks the human with several answers to pick from, and an agent that ends its turn.

async function asks(
  world: TFlowWorld,
  question: string,
  answers: DataTable,
  detail?: string,
): Promise<void> {
  const { agents } = await world.tFlow();
  await agents.of(world.work).asks(question, answers.raw().flat(), detail);
  expect(await world.workNow()).toMatchObject({ state: 'asking', question: { question } });
}

Given(
  'its agent asked/asks {string}, with these answers:',
  (world: TFlowWorld, question: string, answers: DataTable) => asks(world, question, answers),
);

Given(
  'its agent asked/asks {string}, with the detail {string} and these answers:',
  (world: TFlowWorld, question: string, detail: string, answers: DataTable) =>
    asks(world, question, answers, detail),
);

/** Its step is not done, so it waits for a word of the human's. */
Given('its agent ended/ends its turn without handing over', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).stops();
});

/** As when a command that it left running has ended. */
Given('its agent went/goes on by itself', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).goesOn();
});
