import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// Work where a scenario has several pieces of it, and tells them apart by their titles.

Given(
  'work {string} whose agent is on the step {string}',
  async (world: TFlowWorld, title: string, step: string) => {
    const { works } = await world.tFlow();
    const work = await works.addAt(step, { description: title });
    expect(work).toMatchObject({ title, step, state: 'working' });
    world.work.add(work);
  },
);

/** On the flow "Quick fix", which is the shortest. */
Given('work {string} that is done', async (world: TFlowWorld, title: string) => {
  const { works } = await world.tFlow();
  const work = await works.finish(await works.add(title, { flow: 'quick-fix' }));
  expect(work).toMatchObject({ title, state: 'done' });
  world.work.add(work);
});

Given(
  'an agent at work on {string} in quietloop\\/ledger',
  async (world: TFlowWorld, title: string) => {
    const { project, works } = await world.its(Ledger).onTheBoard();
    const work = await works.add(title);
    expect(work).toMatchObject({ title, state: 'working', repository: project.id });
    world.work.add(work);
  },
);

// What the human does to it. It may be refused, and what comes of it is for the steps after it to say.

When('the human approves the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.approve(world.work.called(title)));
});

Given('the human approved the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await api.approve(world.work.called(title));
});

When('the human retries the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.retry(world.work.called(title)));
});

When('the human starts the work {string} now', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.startNow(world.work.called(title)));
});

Given('the human resumed the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  expect((await api.resume(world.work.called(title))).state).not.toBe('paused');
});

When(
  'the human answers {string} to the agent of {string}',
  async (world: TFlowWorld, option: string, title: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.answer(world.work.called(title), { option }));
  },
);

When(
  'the human writes/wrote {string} to the agent of {string}',
  async (world: TFlowWorld, text: string, title: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.say(world.work.called(title), text));
  },
);

// What becomes of it.

Then(
  'the agent of {string} has read the message {string}',
  async (world: TFlowWorld, title: string, text: string) => {
    const { agents } = await world.tFlow();
    expect(await agents.of({ id: world.work.called(title) }).heard()).toEqual([text]);
  },
);

/** Everything since the work was added. */
Then(
  'the agent of {string} was told {int} thing(s) in all',
  async (world: TFlowWorld, title: string, count: number) => {
    const { agents } = await world.tFlow();
    expect(await agents.of({ id: world.work.called(title) }).told()).toHaveLength(count);
  },
);

Then('the work {string} needs nothing of the human', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  expect((await api.work(world.work.called(title))).needsYou).toBe(false);
});

Given('the agent of {string} failed/fails', async (world: TFlowWorld, title: string) => {
  const { api, agents } = await world.tFlow();
  const id = world.work.called(title);
  await agents.of({ id }).fails('API error 529: overloaded.');
  expect(await api.work(id)).toMatchObject({ state: 'failed' });
});

/** It is its turn: what it says is taken in, and stands at the end of its session. */
Then('the agent of {string} goes on', async (world: TFlowWorld, title: string) => {
  const { api, agents } = await world.tFlow();
  const id = world.work.called(title);
  await agents.of({ id }).says('Going on.');
  const { entries } = await api.session(id);
  expect(entries.at(-1)).toMatchObject({ kind: 'text', text: 'Going on.' });
});

/** Nobody does anything for it. The step waits until it has. */
Then('the work {string} starts by itself', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  const state = async () => (await api.work(world.work.called(title))).state;
  await expect.poll(state, { timeout: 10_000 }).toBe('working');
});
