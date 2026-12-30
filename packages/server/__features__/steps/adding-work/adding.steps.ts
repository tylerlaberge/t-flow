import type { AddWork, Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, type DocString, Given, When } from 'quickpickle';
import { expect } from 'vitest';

// The human adds work. In a When it may be refused, and what comes of it is for the steps after it to say.

const samples = new SampleFiles();

async function add(world: TFlowWorld, input: AddWork): Promise<Work> {
  const { api } = await world.tFlow();
  const work = await api.addWork(input);
  world.work.add(work);
  return work;
}

const asksFor = (world: TFlowWorld, input: AddWork) => world.request.send(add(world, input));

Given('work described as {string}', async (world: TFlowWorld, description: string) => {
  expect(await add(world, { description })).toMatchObject({ title: description, state: 'working' });
});

// In words

When('the human adds work described as {string}', (world: TFlowWorld, description: string) =>
  asksFor(world, { description }),
);

When('the human adds work described as:', (world: TFlowWorld, description: DocString) =>
  asksFor(world, { description: `${description}` }),
);

When(
  'the human adds work described as {string}, with the note {string}',
  (world: TFlowWorld, description: string, note: string) => asksFor(world, { description, note }),
);

When(
  'the human adds work described as {string}, on the flow {string}',
  async (world: TFlowWorld, description: string, name: string) => {
    const { api } = await world.tFlow();
    const flow = (await api.flows()).flows.find((one) => one.name === name);
    if (!flow) throw new Error(`There is no flow "${name}".`);
    await asksFor(world, { description, flow: flow.id });
  },
);

When(
  'the human adds work described as {string}, on the branch {string}',
  (world: TFlowWorld, description: string, branch: string) =>
    asksFor(world, { description, branch }),
);

When(
  'the human adds work described as {string}, with these files:',
  async (world: TFlowWorld, description: string, table: DataTable) => {
    const { api } = await world.tFlow();
    const attachments: string[] = [];
    for (const [name = ''] of table.raw()) {
      attachments.push((await api.upload(samples.path(name))).id);
    }
    await asksFor(world, { description, attachments });
  },
);

// From a link

When('the human adds work from the link {string}', (world: TFlowWorld, link: string) =>
  asksFor(world, { link }),
);

When(
  'the human adds work from the link {string}, with the note {string}',
  (world: TFlowWorld, link: string, note: string) => asksFor(world, { link, note }),
);

When(
  'the human adds work from the link {string} with {int} times {string} after it',
  (world: TFlowWorld, link: string, times: number, text: string) =>
    asksFor(world, { link: `${link}${text.repeat(times)}` }),
);

// What cannot be added

When('the human adds work with neither a link nor a description', (world: TFlowWorld) =>
  asksFor(world, {}),
);

When('the human adds work with a description of spaces', (world: TFlowWorld) =>
  asksFor(world, { description: '   ' }),
);

When('the human adds work with both a link and a description', (world: TFlowWorld) =>
  asksFor(world, {
    link: 'https://github.com/quietloop/switchyard/issues/412',
    description: 'Something else entirely',
  }),
);

When('the human adds work with a file that was never uploaded', (world: TFlowWorld) =>
  asksFor(world, { description: 'Bump Node to 22', attachments: ['no-such-upload'] }),
);

When('the human adds work with a flow that is not configured', (world: TFlowWorld) =>
  asksFor(world, { description: 'Bump Node to 22', flow: 'no-such-flow' }),
);
