import { asWritten } from '@t-flow/testing/features/characters';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { When } from 'quickpickle';

// The titles that an agent gives its work. T-Flow may refuse one, which is for the steps after it to say.

async function gives(world: TFlowWorld, title: string): Promise<void> {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).names(title));
}

When('its agent gives the work a title written as {string}', (world: TFlowWorld, title: string) =>
  gives(world, asWritten(title)),
);

When(
  'its agent gives the work a title of {int} times {string}',
  (world: TFlowWorld, times: number, text: string) => gives(world, text.repeat(times)),
);
