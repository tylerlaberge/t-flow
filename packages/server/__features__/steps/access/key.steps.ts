import { Elsewhere } from '@t-flow/testing/features/elsewhere';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { callerWith } from './callers.js';

// The key of T-Flow, as it stays the same or is made anew, and where it is kept.

/** The key that the human got from the first start, and the one that another developer has. */
class Keys {
  humans = '';
  anothers = '';
}

Given('the human has the key of T-Flow', async (world: TFlowWorld) => {
  const { server, api, project } = await world.tFlow();
  expect((await api.project()).directory).toBe(project.directory);
  world.its(Keys).humans = server.key;
});

When(
  'T-Flow is stopped, and started for another developer, who has a home folder of their own',
  async (world: TFlowWorld) => {
    const { server, project } = await world.tFlow();
    await server.stop();
    project.tFlowHomeIs(project.outside('of-another-developer'));
    await project.home.write('settings.yaml', 'agents:\n  runtime: puppet\n');
    world.its(Keys).anothers = (await world.its(Elsewhere).startIn(project)).server.key;
  },
);

When(
  'T-Flow is stopped, and starts again after its file "key" was deleted',
  async (world: TFlowWorld) => {
    const { server, project } = await world.tFlow();
    await server.stop();
    expect(await project.home.exists('key')).toBe(true);
    await project.home.delete('key');
    await server.start();
  },
);

Then('the key of the other developer is not the one that the human has', (world: TFlowWorld) => {
  const { humans, anothers } = world.its(Keys);
  expect(anothers).toHaveLength(humans.length);
  expect(anothers).not.toBe(humans);
});

Then('T-Flow has the key that the human has', async (world: TFlowWorld) => {
  expect((await world.tFlow()).server.key).toBe(world.its(Keys).humans);
  await (await callerWith(world, world.its(Keys).humans)).project();
});

Then('T-Flow has another key than the human has', async (world: TFlowWorld) => {
  expect((await world.tFlow()).server.key).not.toBe(world.its(Keys).humans);
});

Then(
  'a caller who shows the key that the human has is refused with status {int} and the code {string}',
  async (world: TFlowWorld, status: number, code: string) => {
    const caller = await callerWith(world, world.its(Keys).humans);
    await expect(caller.project()).rejects.toMatchObject({ status, code });
  },
);

Then(
  'the key of T-Flow is 32 bytes, written so that an address can hold them',
  async (world: TFlowWorld) => {
    const { key } = (await world.tFlow()).server;
    expect(key).toMatch(/^[\w-]+$/);
    expect(Buffer.from(key, 'base64url')).toHaveLength(32);
  },
);

Then(
  'the file "key" of the home folder holds the key of T-Flow, and has the mode 600',
  async (world: TFlowWorld) => {
    const { server, project } = await world.tFlow();
    expect((await project.home.read('key')).trim()).toBe(server.key);
    expect((await project.home.modes()).key).toBe('600');
  },
);
