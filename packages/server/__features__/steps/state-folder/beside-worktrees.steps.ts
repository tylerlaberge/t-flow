import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { When } from 'quickpickle';

// What lies in the folder ".t-flow" of a checkout beside the worktrees of agents.

When(
  'a file {string} and a file {string} lie in the repository',
  async (world: TFlowWorld, ...files: string[]) => {
    const { project } = await world.repository();
    for (const file of files) await project.write(file, 'Left here.\n');
  },
);
