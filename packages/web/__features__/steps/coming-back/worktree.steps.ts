import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { When } from 'quickpickle';

// Work whose worktree is gone, on its page.

When(
  'the human presses {string} among the marks of the session',
  async (world: TFlowWorld, name: string) => {
    const { log } = (await world.app()).work.session;
    await log.getByRole('note').getByRole('button', { name, exact: true }).click();
  },
);
