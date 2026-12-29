import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// Work that starts from a link, and the links that its agent hands over. "Its agent" is the agent of the
// work that was spoken of last.

Given('the default flow takes a link', (world: TFlowWorld) => {
  world.startsWith({ defaultFlowTakes: 'link' });
});

Given('work from the link {string}', async (world: TFlowWorld, link: string) => {
  const { api } = await world.tFlow();
  const work = await api.addWork({ link });
  expect(work).toMatchObject({ state: 'working', source: { kind: 'link' } });
  world.work.add(work);
});

Given(
  'its agent handed/hands over {string}, with these links:',
  async (world: TFlowWorld, title: string, table: DataTable) => {
    const { agents } = await world.tFlow();
    const links = table.rows().map(([label = '', url = '']) => ({ label, url }));
    await agents.of(world.work).handsOver({ title, links });
  },
);

Given('its agent gave the work the title {string}', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).names(title);
  expect(await world.workNow()).toMatchObject({ title });
});

When('its agent gives the work the title {string}', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).names(title));
});

Then('there is no work on the board', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.listWork()).toEqual([]);
});
