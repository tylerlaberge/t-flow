import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { HomeLock } from '../../../src/server/home-lock.js';
import { Servers } from './servers.js';

const isTaken = async (world: TFlowWorld) => HomeLock.isTaken(await world.its(Servers).place());

Given('nobody has the lock', async (world: TFlowWorld) => {
  // Taken once and let go, so that its file is there already: no server has to make it.
  await (await world.its(Servers).asks()).end();
  expect(await isTaken(world)).toBe(false);
});

Given('a server has the lock', async (world: TFlowWorld) => {
  const servers = world.its(Servers);
  servers.first = await servers.asks();
  expect(servers.first.hasTheLock).toBe(true);
});

Given('a server has the lock, as a program of its own', async (world: TFlowWorld) => {
  const servers = world.its(Servers);
  servers.first = await servers.asksAsAProgram();
  expect(servers.first.hasTheLock).toBe(true);
});

When('another server asks for the lock', async (world: TFlowWorld) => {
  const servers = world.its(Servers);
  servers.last = await servers.asks();
});

When('that server lets go of the lock', async (world: TFlowWorld) => {
  await world.its(Servers).first?.end();
});

When('that program is killed', async (world: TFlowWorld) => {
  await world.its(Servers).first?.end();
});

When(
  '{int} servers ask for the lock in the same instant, each as a program of its own',
  async (world: TFlowWorld, count: number) => {
    const servers = world.its(Servers);
    servers.atOnce = await Promise.all(
      Array.from({ length: count }, () => servers.asksAsAProgram()),
    );
  },
);

Then('it does not get it', (world: TFlowWorld) => {
  expect(world.its(Servers).last?.hasTheLock).toBe(false);
});

Then('the lock is taken', async (world: TFlowWorld) => {
  expect(await isTaken(world)).toBe(true);
});

Then('the lock is free', async (world: TFlowWorld) => {
  expect(await isTaken(world)).toBe(false);
});

Then('the next server that asks for the lock gets it', async (world: TFlowWorld) => {
  expect((await world.its(Servers).asks()).hasTheLock).toBe(true);
});

Then('{int} of them has/have it', (world: TFlowWorld, count: number) => {
  expect(world.its(Servers).atOnce.filter((server) => server.hasTheLock)).toHaveLength(count);
});
