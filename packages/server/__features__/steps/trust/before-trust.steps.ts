import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AskedOfWork } from './asked-of-work.js';
import { BoardBefore } from './board-before.js';

// What the human can see in a repository that they do not trust, and what is refused there.

Then(
  'T-Flow says that up to {int} agents may run at once',
  async (world: TFlowWorld, limit: number) => {
    const { api } = await world.tFlow();
    expect((await api.project()).agents.limit).toBe(limit);
  },
);

Then('T-Flow names models for agents to run with', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.models()).models.length).toBeGreaterThan(0);
});

Then('T-Flow serves the page of the app', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const page = await api.page('/');
  expect(page).toMatchObject({ status: 200, contentType: expect.stringContaining('text/html') });
  expect(page.body).toContain('<title>T-Flow</title>');
});

When(
  'the human sends the file {string}, to attach it to something later',
  async (world: TFlowWorld, name: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.upload(new SampleFiles().path(name)));
  },
);

// Work of a board that was kept by a version of T-Flow which did not ask

async function startsAsIfItNeverAsked(world: TFlowWorld, end: 'stop' | 'kill'): Promise<void> {
  const { server, project } = await world.tFlow();
  await world.its(BoardBefore).note();
  await server[end]();
  project.forgetTrust();
  await server.startAndAsk();
}

Given(
  'T-Flow is/was killed, and started as if it had never asked whether the human trusts anything',
  (world: TFlowWorld) => startsAsIfItNeverAsked(world, 'kill'),
);

Given(
  'T-Flow was stopped, and started as if it had never asked whether the human trusts anything',
  (world: TFlowWorld) => startsAsIfItNeverAsked(world, 'stop'),
);

When('each of these is asked of T-Flow:', async (world: TFlowWorld, table: DataTable) => {
  await world.its(BoardBefore).note();
  for (const [title = '', to = ''] of table.rows()) await world.its(AskedOfWork).ask(title, to);
});

Then(
  'each is refused with status {int} and the code {string}',
  (world: TFlowWorld, status: number, code: string) => {
    const { answers } = world.its(AskedOfWork);
    expect(answers.length).toBeGreaterThan(0);
    expect(answers).toEqual(answers.map(({ to }) => ({ to, status, code })));
  },
);

/** As T-Flow showed them before the last thing that was done: all of the work, and of its sessions. */
Then('the board and every session are as they were before', async (world: TFlowWorld) => {
  const before = world.its(BoardBefore);
  expect(before.noted.board.length).toBeGreaterThan(0);
  expect(await before.now()).toEqual(before.noted);
});

// What T-Flow took up

const takenUp = async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  return (await api.listWork()).filter((work) => work.resumed).map((work) => work.title);
};

Then('no work says that it was taken up again', async (world: TFlowWorld) => {
  expect(await takenUp(world)).toEqual([]);
});

Then(
  '{string} is the only work that says it was taken up again',
  async (world: TFlowWorld, title: string) => {
    expect(await takenUp(world)).toEqual([title]);
  },
);

Then(
  'T-Flow says of what it took over: {int} resumed, {int} that wait for an answer, {int} at an open gate',
  async (world: TFlowWorld, resumed: number, waitingOnYou: number, gatesOpen: number) => {
    const { api } = await world.tFlow();
    expect((await api.project()).restored).toEqual({ resumed, waitingOnYou, gatesOpen });
  },
);
