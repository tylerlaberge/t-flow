import { readdir } from 'node:fs/promises';
import type { EntryOf } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { RealAgents, SLOW } from './real-agent.js';

// Claude itself as the agent. It takes its time, so the steps wait for what it does, and it does nothing the
// same way twice, so they look at what it was asked for and at nothing else.

Given('T-Flow runs real agents', (world: TFlowWorld) => {
  world.its(RealAgents).begin();
});

Given(
  'agents run under the setting "permissions: {word}"',
  (world: TFlowWorld, permissions: string) => {
    if (permissions !== 'auto' && permissions !== 'accept-edits')
      throw new Error(`"${permissions}" is none of the settings that these scenarios need.`);
    world.startsWith({ permissions });
  },
);

Given(
  'agents run under the setting "permissions: bypass", which was allowed at the start',
  (world: TFlowWorld) => {
    world.startsWith({ permissions: 'bypass', allowBypass: true });
  },
);

Given(
  'a real agent at work on {string}, by the flow {string}',
  async (world: TFlowWorld, description: string, flow: string) => {
    const agents = world.its(RealAgents);
    agents.begin();
    expect(await agents.add({ description }, flow)).toMatchObject({ state: 'working' });
  },
);

Given(
  'a real agent at work on the link {string}, by the flow {string}',
  async (world: TFlowWorld, link: string, flow: string) => {
    const agents = world.its(RealAgents);
    agents.begin();
    expect(await agents.add({ link }, flow)).toMatchObject({ state: 'working' });
  },
);

When(
  'the human adds {string}, by the flow {string}',
  async (world: TFlowWorld, description: string, flow: string) => {
    await world.its(RealAgents).add({ description }, flow);
  },
);

// How far it is

Given('the real agent has come to the gate {string}', (world: TFlowWorld, gate: string) =>
  world.its(RealAgents).comesTo('waiting', gate),
);

Given('the real agent asked the human something', (world: TFlowWorld) =>
  world.its(RealAgents).comesTo('asking'),
);

Given(
  'the real agent is in the middle of a command that has {string} in it',
  async (world: TFlowWorld, part: string) => {
    await expect.poll(async () => (await world.workNow()).live, SLOW).toContain(part);
  },
);

When('the real agent works no longer', async (world: TFlowWorld) => {
  await expect.poll(async () => (await world.workNow()).state, SLOW).not.toBe('working');
});

Then('the work {string} comes to be done', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  const id = world.work.called(title);
  await expect.poll(async () => (await api.work(id)).state, SLOW).toBe('done');
});

Then('T-Flow comes to have no worktree', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  await expect.poll(() => project.worktrees()).toEqual([]);
});

// What it did

/** But for the end of the line, which a program may write or not. */
Then(
  'the file {string} of its worktree says {string}, and nothing else',
  async (world: TFlowWorld, path: string, text: string) => {
    const { works } = await world.tFlow();
    expect((await works.file(world.work, path)).trim()).toBe(text);
  },
);

Then(
  'there is no file {string} in its worktree, which that command writes at its end',
  async (world: TFlowWorld, path: string) => {
    const { worktree } = await world.workNow();
    if (!worktree) throw new Error('The work has no worktree.');
    expect(await readdir(worktree)).not.toContain(path);
  },
);

Then(
  'the file {string} of its worktree has {string} in it',
  async (world: TFlowWorld, path: string, part: string) => {
    const { works } = await world.tFlow();
    expect(await works.file(world.work, path)).toContain(part);
  },
);

Then(
  'the session has a finished tool call that names {string}',
  async (world: TFlowWorld, name: string) => {
    const { api } = await world.tFlow();
    const { entries } = await api.session(world.work.id);
    const calls = entries.filter((entry): entry is EntryOf<'tool'> => entry.kind === 'tool');
    const finished = calls.filter((call) => call.state === 'done').map((call) => call.title);
    expect(finished).toContainEqual(expect.stringContaining(name));
  },
);

Then(
  'the session shows the command that has {string} in it as interrupted',
  async (world: TFlowWorld, part: string) => {
    const { api } = await world.tFlow();
    const { entries } = await api.session(world.work.id);
    const calls = entries.filter((entry): entry is EntryOf<'tool'> => entry.kind === 'tool');
    const states = calls.filter(({ title }) => title.includes(part)).map(({ state }) => state);
    expect(states).toEqual(['interrupted']);
  },
);

Then('the session has a handoff', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  expect(entries.map((entry) => entry.kind)).toContain('handoff');
});

Then('the work says that the model has read tokens for it', async (world: TFlowWorld) => {
  expect((await world.workNow()).usage.inputTokens).toBeGreaterThan(0);
});

Then(
  'the work says that the context holds tokens, of a window of at least {int}',
  async (world: TFlowWorld, window: number) => {
    const { context } = await world.workNow();
    expect(context?.tokens).toBeGreaterThan(0);
    expect(context?.window).toBeGreaterThanOrEqual(window);
  },
);

/** Whoever signs in with an API key has no plan, and so no limits to read: this needs a plan. */
Then(
  'T-Flow says how much of the 5-hour limit is used, and how much of the weekly one',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const { planUsage } = await api.project();
    expect(planUsage?.fiveHour?.percent).toBeGreaterThanOrEqual(0);
    expect(planUsage?.week?.percent).toBeGreaterThanOrEqual(0);
  },
);

// What it asks the human

Given(
  'the human is asked the question {string}, with these answers:',
  async (world: TFlowWorld, question: string, answers: DataTable) => {
    const { question: asked } = await world.workNow();
    expect(asked).toMatchObject({ kind: 'question', question });
    expect(asked?.options.map((option) => option.label)).toEqual(answers.raw().flat());
  },
);

Given(
  'the human is asked to allow a call that has {string} in it',
  async (world: TFlowWorld, part: string) => {
    const { question } = await world.workNow();
    expect(question).toMatchObject({ kind: 'permission' });
    expect(question?.question).toContain(part);
  },
);

Then('the human was asked nothing in the session', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  expect(entries.filter((entry) => entry.kind === 'question')).toEqual([]);
});

// What it reads in a link

Given(
  'the work is called {string} until its agent has read that',
  (world: TFlowWorld, title: string) => {
    expect(world.its(RealAgents).firstTitle).toBe(title);
  },
);

Then('the work is no longer called {string}', async (world: TFlowWorld, title: string) => {
  expect((await world.workNow()).title).not.toBe(title);
});

Then('the links of the work are called:', async (world: TFlowWorld, names: DataTable) => {
  const { links } = await world.workNow();
  expect(links.map((link) => link.name)).toEqual(names.raw().flat());
});
