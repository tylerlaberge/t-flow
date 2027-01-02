import { ApiClient } from '@t-flow/testing/api/api-client';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { When } from 'quickpickle';
import { callerWith, stranger } from './callers.js';

// What a caller asks of T-Flow who does not have its key, or shows something else for it.

const READS: Record<string, (caller: ApiClient, work: () => string) => Promise<unknown>> = {
  'the board': (caller) => caller.listWork(),
  'the session of the work': (caller, work) => caller.session(work()),
  'the repository': (caller) => caller.project(),
  'whether T-Flow is well': (caller) => caller.health(),
  'the errors': (caller) => caller.errors(),
};

for (const [what, read] of Object.entries(READS)) {
  When(`a caller without the key asks for ${what}`, async (world: TFlowWorld) => {
    await world.request.send(read(await stranger(world), () => world.work.id));
  });
}

When(
  'a caller without the key adds work described as {string}',
  async (world: TFlowWorld, description: string) => {
    await world.request.send((await stranger(world)).addWork({ description }));
  },
);

When(
  'a caller without the key sends the file {string}',
  async (world: TFlowWorld, name: string) => {
    await world.request.send((await stranger(world)).upload(new SampleFiles().path(name)));
  },
);

When('a caller without the key approves the work', async (world: TFlowWorld) => {
  await world.request.send((await stranger(world)).approve(world.work.id));
});

When('a caller without the key allows that call', async (world: TFlowWorld) => {
  const caller = await stranger(world);
  await world.request.send(caller.answer(world.work.id, { option: 'Allow once' }));
});

When(
  'a caller without the key has the agent of the work run a command',
  async (world: TFlowWorld) => {
    const act = { act: 'shell', command: 'true' };
    const caller = await stranger(world);
    await world.request.send(caller.post(`/puppet/agents/${world.work.id}/acts`, act));
  },
);

When(
  'a caller without the key says how much of the Claude plan is used',
  async (world: TFlowWorld) => {
    await world.request.send((await stranger(world)).post('/puppet/plan', { usage: null }));
  },
);

When(
  'a caller without the key asks for a turn for the command {string} of the work',
  async (world: TFlowWorld, command: string) => {
    const caller = await stranger(world);
    const asked = { work: world.work.id, command };
    await world.request.send(caller.post('/api/heavy-commands', asked));
  },
);

// Something else in place of the key

const NEARLY: Record<string, (key: string) => string> = {
  'the key with another last letter': (key) =>
    `${key.slice(0, -1)}${key.endsWith('A') ? 'B' : 'A'}`,
  'the key with one more letter': (key) => `${key}A`,
  '"x" for the key': () => 'x',
  'nothing for the key': () => '',
};

for (const [what, nearly] of Object.entries(NEARLY)) {
  When(`a caller asks for the repository, and shows ${what}`, async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    await world.request.send((await callerWith(world, nearly(server.key))).project());
  });
}

When(
  'a caller asks for the repository, and shows the key, in the cookie of another port',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    const cookie = {
      name: `t-flow-key-${Number(new URL(server.url).port) + 1}`,
      value: server.key,
    };
    await world.request.send(new ApiClient({ url: server.url, cookie }).project());
  },
);
