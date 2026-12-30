import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { WorkThatComesTogether } from './work-that-comes-together.js';

// Work that an agent was on, and that comes to the board from several places at once. A slash between two
// words offers a choice in a step, unless there is a backslash before it.

/** By every count that the app was told of since it began to listen, and by the board now. */
Then('at no moment did more than {int} agent(s) run', async (world: TFlowWorld, limit: number) => {
  expect(await world.its(WorkThatComesTogether).mostAtOnce()).toBe(limit);
});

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
