import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';
import { Listening } from '../sessions/listening.js';

Then(
  'the app is told that the work runs the heavy command {string}',
  async (world: TFlowWorld, command: string) => {
    const told = () => world.its(Listening).ofWork(world.work.id);
    const running = expect.objectContaining({ heavy: [{ command, state: 'running' }] });
    await expect.poll(told, { timeout: 10_000 }).toContainEqual(running);
  },
);
