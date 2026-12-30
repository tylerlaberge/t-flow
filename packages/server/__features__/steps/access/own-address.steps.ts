import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type Addressed, OwnAddress } from '../../../src/http/own-address.js';

/** The request that came in last, and whether it was let in. */
class CameIn {
  private isLetIn: boolean | null = null;

  comesIn(request: Addressed): void {
    this.isLetIn = new OwnAddress().allows(request);
  }

  get wasLetIn(): boolean {
    if (this.isLetIn === null) throw new Error('No step before this one has a request come in.');
    return this.isLetIn;
  }
}

When(
  'a request for {string} comes in on port {int}, which no page sent',
  (world: TFlowWorld, host: string, port: number) => {
    world.its(CameIn).comesIn({ host, origin: undefined, port });
  },
);

When(
  'a request for {string} comes in on port {int}, which a page of {string} sent',
  (world: TFlowWorld, host: string, port: number, origin: string) => {
    world.its(CameIn).comesIn({ host, origin, port });
  },
);

When('a request that names no host comes in on port {int}', (world: TFlowWorld, port: number) => {
  world.its(CameIn).comesIn({ host: undefined, origin: undefined, port });
});

Then('it is let in', (world: TFlowWorld) => {
  expect(world.its(CameIn).wasLetIn).toBe(true);
});

Then('it is not let in', (world: TFlowWorld) => {
  expect(world.its(CameIn).wasLetIn).toBe(false);
});
