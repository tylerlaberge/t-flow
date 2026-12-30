import type { EntryOf } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What an agent asks the human, and what they answer.

When('the human answers with the option {string}', async (world: TFlowWorld, option: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.answer(world.work.id, { option }));
});

When(
  'the agent of {string} asks a question, and the human answers it',
  async (world: TFlowWorld, title: string) => {
    const { api, agents } = await world.tFlow();
    const work = { id: world.work.called(title) };
    await agents.of(work).asks('Which key?', ['KMS', 'Vault']);
    expect(await api.work(work.id)).toMatchObject({ state: 'asking' });
    await world.request.send(api.answer(work.id, { option: 'KMS' }));
  },
);

Then('its agent still asks {string}', async (world: TFlowWorld, question: string) => {
  expect(await world.workNow()).toMatchObject({ state: 'asking', question: { question } });
});

/** It ended its turn before its step was done. There is nothing to pick from. */
Then('its agent waits for a reply to {string}', async (world: TFlowWorld, said: string) => {
  expect(await world.workNow()).toMatchObject({
    state: 'asking',
    question: { kind: 'reply', question: said, options: [] },
  });
});

Then('the question is still open', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  const asked = entries.filter((entry): entry is EntryOf<'question'> => entry.kind === 'question');
  expect((await world.workNow()).question).not.toBeNull();
  expect(asked.at(-1)).toMatchObject({ answer: null });
});

Then('no question is open', async (world: TFlowWorld) => {
  expect((await world.workNow()).question).toBeNull();
});

/** Every question that was asked in the session, and how the last of them was answered. */
Then('the session has the answer {string} to it', async (world: TFlowWorld, answer: string) => {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  const asked = entries.filter((entry): entry is EntryOf<'question'> => entry.kind === 'question');
  expect(asked.at(-1)?.answer).toBe(answer);
});
