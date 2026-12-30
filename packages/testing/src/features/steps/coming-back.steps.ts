import { Given } from 'quickpickle';
import { NewCopy } from '../new-copy.js';
import type { TFlowWorld } from '../t-flow-world.js';

// quietloop/switchyard, once the human has deleted their copy and cloned it again, or has moved its folder.
// A folder is named from the one that all repositories of a scenario are in: until then it is in
// "switchyard". A slash between two words offers a choice in a step, unless there is a backslash before it.

/** Its remote has them as they are now. What is committed later is on this disk alone. */
Given('every branch of quietloop\\/switchyard was pushed', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.push();
});

Given(
  'the human deletes/deleted their copy, clones/cloned it again into {string} and starts/started T-Flow there',
  async (world: TFlowWorld, folder: string) => {
    const copy = world.its(NewCopy);
    await copy.firstIsDeleted();
    await copy.isClonedInto(folder);
    await copy.tFlowStartsThere();
  },
);

Given(
  'the human moves/moved the folder of quietloop\\/switchyard to {string}, and starts/started T-Flow there',
  async (world: TFlowWorld, folder: string) => {
    const copy = world.its(NewCopy);
    await copy.isMovedTo(folder);
    await copy.tFlowStartsThere();
  },
);

/** They trust it with that. All that T-Flow had of the first is of the new copy from then on. */
Given('the human says/said that the new copy is the one they had', async (world: TFlowWorld) => {
  const api = await world.its(NewCopy).api();
  await api.trust('switchyard');
});

/** They trust it with that, as a repository that T-Flow never saw. */
Given(
  'the human says/said that the new copy is another repository, which they trust',
  async (world: TFlowWorld) => {
    const api = await world.its(NewCopy).api();
    await api.trust();
  },
);
