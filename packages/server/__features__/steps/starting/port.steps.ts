import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FreePort } from '../../../src/http/free-port.js';

/** The port that another program has, or had, and the one that T-Flow then takes. */
class Port {
  others = 0;
  taken: number | null = null;
}

/** Another program that listens on some port, at this address of the machine. */
async function anotherProgram(world: TFlowWorld, address: string): Promise<Server> {
  const program = createServer().listen(0, address);
  await once(program, 'listening');
  const listens = program.address();
  if (typeof listens !== 'object' || listens === null) throw new Error('It has no port.');
  world.its(Port).others = listens.port;
  return program;
}

Given(
  'another program listens on a port, at the address {string}',
  async (world: TFlowWorld, address: string) => {
    const program = await anotherProgram(world, address);
    await world.closing.add(() => {
      program.close();
    });
  },
);

Given('another program listened on a port, and has ended', async (world: TFlowWorld) => {
  const program = await anotherProgram(world, '127.0.0.1');
  program.close();
  await once(program, 'close');
});

When('T-Flow looks whether it can have that port', async (world: TFlowWorld) => {
  const port = world.its(Port);
  port.taken = await new FreePort().orAny(port.others);
});

/** To listen on port 0 is to ask the system for any that is free. */
Then('it takes any free port in its place', (world: TFlowWorld) => {
  expect(world.its(Port).taken).toBe(0);
});

Then('it takes that port', (world: TFlowWorld) => {
  const { taken, others } = world.its(Port);
  expect(others).toBeGreaterThan(0);
  expect(taken).toBe(others);
});
