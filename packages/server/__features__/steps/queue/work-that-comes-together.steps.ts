import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { workIn } from './work-in-tables.js';
import { isForAnAgent, WorkThatComesTogether } from './work-that-comes-together.js';

// Work that an agent was on, and that comes to the board from several places at once. A slash between two
// words offers a choice in a step, unless there is a backslash before it.

/** All of its work that is working, asking or queued. There may be more, which wants no agent now. */
const isLeftWith = async (world: TFlowWorld, folder: 'switchyard' | 'ledger', table: DataTable) => {
  const work = await world.its(WorkThatComesTogether).leftIn(folder);
  expect(work.filter(isForAnAgent).map((one) => workIn(table, one))).toEqual(table.hashes());
};

Given(
  'an earlier version of T-Flow kept a board in quietloop\\/switchyard, with this work for agents:',
  (world: TFlowWorld, table: DataTable) => isLeftWith(world, 'switchyard', table),
);

Given(
  'an earlier version of T-Flow kept a board in quietloop\\/ledger, with this work for agents:',
  (world: TFlowWorld, table: DataTable) => isLeftWith(world, 'ledger', table),
);

Then('the work for agents stands like this:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const work = (await api.listWork()).filter(isForAnAgent);
  expect(work.map((one) => workIn(table, one))).toEqual(table.hashes());
});

When(
  'each agent that has a place gets its answer or hands over, until none has one',
  (world: TFlowWorld) => world.its(WorkThatComesTogether).allGoOn(),
);

Then('these agents had a place, one after the other:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(WorkThatComesTogether).hadAPlace).toEqual(table.raw().flat());
});

/** By every count that the app was told of since it began to listen, and by the board now. */
Then('at no moment did more than {int} agent(s) run', async (world: TFlowWorld, limit: number) => {
  expect(await world.its(WorkThatComesTogether).mostAtOnce()).toBe(limit);
});

Then(
  'the work {string} is on the step that it was on, waits in the queue, and says that it was taken up again',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    const { work } = world.its(WorkThatComesTogether).before(title);
    const { step, state, resumed } = await api.work(work.id);
    expect({ step, state, resumed }).toEqual({ step: work.step, state: 'queued', resumed: true });
  },
);

Then(
  'the session of {string} says all that it said in that version, and then only that the server restarted',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    const { work, session } = world.its(WorkThatComesTogether).before(title);
    const { entries } = await api.session(work.id);
    expect(session).not.toEqual([]);
    expect(entries.slice(0, session.length)).toEqual(session);
    expect(entries.slice(session.length)).toMatchObject([
      { kind: 'marker', marker: 'server-restarted' },
    ]);
  },
);

/** quietloop/ledger, where its folder is while it is not in its place. */
class Away {
  project: TempProject | null = null;
}

Given(
  'T-Flow is/was stopped, the folder of quietloop\\/ledger is/was moved away, and T-Flow is/was started',
  async (world: TFlowWorld) => {
    const { project } = await world.its(Ledger).onTheBoard();
    const { server } = await world.tFlow();
    await server.stop();
    world.its(Away).project = await project.moveTo('unplugged');
    await server.start();
  },
);

/** The command has T-Flow look where every repository of the board is. */
When(
  'the folder of quietloop\\/ledger is/was back, and the human types/typed "t-flow start --no-open" in quietloop\\/switchyard',
  async (world: TFlowWorld) => {
    const { project: away } = world.its(Away);
    if (away === null) throw new Error('No step before this one moved that folder away.');
    await away.moveTo('ledger');
    const { api, cli } = await world.tFlow();
    const { exitCode, serves } = await cli.start('--no-open');
    expect({ exitCode, serves }).toEqual({ exitCode: 0, serves: false });
    expect((await api.repositories()).map(({ standing }) => standing)).toEqual(['ready', 'ready']);
  },
);

/** An agent acts only once it was told something, and it has not heard of its answer yet. */
Then('the agent of {string} cannot do anything yet', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  const agent = agents.of({ id: world.work.called(title) });
  await expect(agent.says('Going on.')).rejects.toThrow();
});
