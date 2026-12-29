import type { AddWork, Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// The work that is added to a flow. In a When it may be refused, and what comes of it is for the steps
// after it to say.

/** What to name a flow by, for the name that a scenario has for it. */
async function idOf(world: TFlowWorld, name: string): Promise<string> {
  const { api } = await world.tFlow();
  const flow = (await api.flows()).flows.find((one) => one.name === name);
  if (!flow) throw new Error(`There is no flow "${name}".`);
  return flow.id;
}

/** Adds the work to a repository of the board, or to the only one there is. */
async function add(world: TFlowWorld, input: AddWork, repository?: string): Promise<Work> {
  const { api } = await world.tFlow();
  const work = await (repository === undefined ? api : api.in(repository)).addWork(input);
  world.work.add(work);
  return work;
}

When(
  'the human adds the work {string} to the flow {string}',
  async (world: TFlowWorld, description: string, flow: string) => {
    await world.request.send(add(world, { description, flow: await idOf(world, flow) }));
  },
);

When(
  'the human adds the work {string}, and names no flow',
  async (world: TFlowWorld, description: string) => {
    await world.request.send(add(world, { description }));
  },
);

When(
  'the human adds the work {string} in {string}, and names no flow',
  async (world: TFlowWorld, description: string, repository: string) => {
    await world.request.send(add(world, { description }, repository));
  },
);

When(
  'the human adds the work {string} in {string} to the flow {string}',
  async (world: TFlowWorld, description: string, repository: string, flow: string) => {
    const input = { description, flow: await idOf(world, flow) };
    await world.request.send(add(world, input, repository));
  },
);

When(
  'the human adds the link {string} to the flow {string}',
  async (world: TFlowWorld, link: string, flow: string) => {
    await world.request.send(add(world, { link, flow: await idOf(world, flow) }));
  },
);

Then('the work still follows the flow {string}', async (world: TFlowWorld, name: string) => {
  expect((await world.workNow()).flow.name).toBe(name);
});

Then(
  /^the work follows the flow "(.*)", which takes a (link|description)$/,
  async (world: TFlowWorld, name: string, input: string) => {
    expect((await world.workNow()).flow).toMatchObject({ name, input });
  },
);

Then(
  'the work is in {string}, on the flow {string}',
  async (world: TFlowWorld, repository: string, flow: string) => {
    expect(await world.workNow()).toMatchObject({ repository, flow: { name: flow } });
  },
);

Then('the flow of the work still takes a description', async (world: TFlowWorld) => {
  expect((await world.workNow()).flow.input).toBe('description');
});

Then(
  'the work has the title {string}, and is from no link',
  async (world: TFlowWorld, title: string) => {
    expect(await world.workNow()).toMatchObject({
      title,
      source: { kind: 'described' },
      links: [],
    });
  },
);

Then(
  'the work is from the link {string}, and has that link alone, called {string}',
  async (world: TFlowWorld, url: string, name: string) => {
    const { source, links } = await world.workNow();
    expect(source).toEqual({ kind: 'link', url });
    expect(links.map((link) => ({ url: link.url, name: link.name }))).toEqual([{ url, name }]);
  },
);

/** As the repository was before: its main branch is the only one. */
Then('there is no work, no branch and no worktree', async (world: TFlowWorld) => {
  const { api, project } = await world.tFlow();
  expect(await api.listWork()).toEqual([]);
  expect(await project.branches()).toEqual(['main']);
  expect(await project.worktrees()).toEqual([]);
});
